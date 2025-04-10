import { fetchFromTMDB } from '../services/tmdb.service.js';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();




export const isAdmin = async (req, res, next) => {
    try {
        const user = await prisma.user.findUnique({
            where: { id: req.user.id }
        });

        if (!user?.isAdmin) {
            return res.status(403).json({ success: false, message: "Unauthorized: Admin access required" });
        }

        next();
    } catch (error) {
        res.status(500).json({ success: false, message: "Internal server error" });
    }
};


export const addMovie = async (req, res) => {
    try {
        const { 
            title, 
            overview, 
            posterPath, 
            backdropPath, 
            releaseDate, 
            runtime, 
            genres, 
            rating,
            trailer 
        } = req.body;

        const movie = await prisma.movie.create({
            data: {
                title,
                overview,
                posterPath,
                backdropPath,
                releaseDate: new Date(releaseDate),
                runtime,
                genres,
                rating,
                trailer
            }
        });

        res.status(201).json({ success: true, movie });
    } catch (error) {
        console.error("Error in addMovie:", error);
        res.status(500).json({ success: false, message: "Internal server error" });
    }
};



export const getCustomMovies = async (req, res) => {
    try {
        const movies = await prisma.movie.findMany({
            orderBy: { createdAt: 'desc' }
        });

        res.status(200).json({ success: true, movies });
    } catch (error) {
        res.status(500).json({ success: false, message: "Internal server error" });
    }
};



export const deleteMovie = async (req, res) => {
    try {
        const { id } = req.params;
        
        await prisma.movie.delete({
            where: { id: parseInt(id) }
        });

        res.status(200).json({ success: true, message: "Movie deleted successfully" });
    } catch (error) {
        res.status(500).json({ success: false, message: "Internal server error" });
    }
};



export async function getTrendingMovie(req, res) {
    try {
        const data = await fetchFromTMDB("https://api.themoviedb.org/3/trending/movie/day?language=en-US");
       const randomMovie = data.results[Math.floor(Math.random() * data.results?.length)];

       res.json({ success: true, content: randomMovie });
    } catch (error) {
        res.status(500).json({ success: false, message: "Internal Server Error" });
    }
}

export async function getMovieTrailers(req, res) {
    const { id } = req.params;
    try {
        const data = await fetchFromTMDB(`https://api.themoviedb.org/3/movie/${id}/videos?language=en-US`)
        res.json({ success: true, trailers: data.results });
    } catch (error) {
        if(error.message.includes("404")){
           return res.status(404).send(null);
        }
        res.status(500).json({ success: false, message: "Internal Server Error" });
    }
}

export async function getMovieDetails (req, res) {
    const { id } = req.params;
    try {
        const data = await fetchFromTMDB(`https://api.themoviedb.org/3/movie/${id}?language=en-US`)
        res.status(200).json({ success: true, content: data });
    } catch (error) {
        if(error.message.includes("404")){
            return res.status(404).send(null);
         }
        res.status(500).json({ success: false, message: "Internal Server Error" });
    }
}

export async function getSimilarMovies (req, res) {
    const { id } = req.params;
    try {
        const data = await fetchFromTMDB(`https://api.themoviedb.org/3/movie/${id}/similar?language=en-US&page=1`)
        res.status(200).json({ success: true, similar: data.results });
    } catch (error) {
        res.status(500).json({ success: false, message: "Internal Server Error" });
    }
}

export async function getMovieByCategory (req, res) {
    const { category } = req.params;
    try {
        const data = await fetchFromTMDB(`https://api.themoviedb.org/3/movie/${category}?language=en-US&page=1`)
        res.status(200).json({ success: true, content: data.results });
    } catch (error) {
        res.status(500).json({ success: false, message: "Internal Server Error" });
    }
}