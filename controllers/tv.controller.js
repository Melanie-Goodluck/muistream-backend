import { fetchFromTMDB } from '../services/tmdb.service.js';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function getTrendingTv(req, res) {
    try {
        const data = await fetchFromTMDB("https://api.themoviedb.org/3/trending/tv/day?language=en-US");
       const randomMovie = data.results[Math.floor(Math.random() * data.results?.length)];

       res.json({ success: true, content: randomMovie });
    } catch (error) {
        res.status(500).json({ success: false, message: "Internal Server Error" });
    }
} 

export async function getTvTrailers(req, res) {
    const { id } = req.params;
    try {
        const data = await fetchFromTMDB(`https://api.themoviedb.org/3/tv/${id}/videos?language=en-US`)
        res.json({ success: true, trailers: data.results });
    } catch (error) {
        if(error.message.includes("404")){
           return res.status(404).send(null);
        }
        res.status(500).json({ success: false, message: "Internal Server Error" });
    }
}

export async function getTvDetails (req, res) {
    const { id } = req.params;
    try {
        const data = await fetchFromTMDB(`https://api.themoviedb.org/3/tv/${id}?language=en-US`)
        res.status(200).json({ success: true, content: data });
    } catch (error) {
        if(error.message.includes("404")){
            return res.status(404).send(null);
         }
        res.status(500).json({ success: false, message: "Internal Server Error" });
    }
}

export async function getSimilarTvs (req, res) {
    const { id } = req.params;
    try {
        const data = await fetchFromTMDB(`https://api.themoviedb.org/3/tv/${id}/similar?language=en-US&page=1`)
        res.status(200).json({ success: true, similar: data.results });
    } catch (error) {
        res.status(500).json({ success: false, message: "Internal Server Error" });
    }
}

export async function getTvsByCategory (req, res) {
    const { category } = req.params;
    try {
        const data = await fetchFromTMDB(`https://api.themoviedb.org/3/tv/${category}?language=en-US&page=1`)
        res.status(200).json({ success: true, content: data.results });
    } catch (error) {
        res.status(500).json({ success: false, message: "Internal Server Error" });
    }
}


export const addTvShow = async (req, res) => {
    try {
        const { 
            title, 
            overview, 
            posterPath, 
            backdropPath, 
            firstAirDate,
            lastAirDate,
            numberOfSeasons,
            numberOfEpisodes,
            genres, 
            rating,
            trailer 
        } = req.body;

        const tvShow = await prisma.tvShow.create({
            data: {
                title,
                overview,
                posterPath,
                backdropPath,
                firstAirDate: new Date(firstAirDate),
                lastAirDate: lastAirDate ? new Date(lastAirDate) : null,
                numberOfSeasons,
                numberOfEpisodes,
                genres,
                rating,
                trailer
            }
        });

        res.status(201).json({ success: true, tvShow });
    } catch (error) {
        console.error("Error in addTvShow:", error);
        res.status(500).json({ success: false, message: "Internal server error" });
    }
};

export const getCustomTvShows = async (req, res) => {
    try {
        const tvShows = await prisma.tvShow.findMany({
            orderBy: { createdAt: 'desc' }
        });

        res.status(200).json({ success: true, tvShows });
    } catch (error) {
        res.status(500).json({ success: false, message: "Internal server error" });
    }
};

export const deleteTvShow = async (req, res) => {
    try {
        const { id } = req.params;
        
        await prisma.tvShow.delete({
            where: { id: parseInt(id) }
        });

        res.status(200).json({ success: true, message: "TV Show deleted successfully" });
    } catch (error) {
        res.status(500).json({ success: false, message: "Internal server error" });
    }
};