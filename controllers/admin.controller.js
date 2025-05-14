import { PrismaClient } from '@prisma/client';
import { checkDiscountEligibility } from '../middleware/checkRentalValidity.js';

const prisma = new PrismaClient();

// Middleware to check if user is admin
export const isAdmin = async (req, res, next) => {
    try {
        // Make sure req.user exists
        if (!req.user || !req.user.id) {
            return res.status(401).json({ success: false, message: "Unauthorized: User not authenticated" });
        }

        const user = await prisma.user.findUnique({
            where: { id: req.user.id },
            select: { isAdmin: true }
        });

        if (!user?.isAdmin) {
            return res.status(403).json({ success: false, message: "Unauthorized: Admin access required" });
        }

        next();
    } catch (error) {
        console.error("Error in isAdmin middleware:", error);
        res.status(500).json({ success: false, message: "Internal server error" });
    }
};



// Correct middleware version
export const isVip = async (req, res, next) => {
    try {
        // Make sure req.user exists
        if (!req.user || !req.user.id) {
            return res.status(401).json({ success: false, message: "Unauthorized: User not authenticated" });
        }

        const user = await prisma.user.findUnique({
            where: { id: req.user.id },
            select: { isVip: true, isAdmin: true }
        });

        // Allow access if user is either VIP or Admin
        if (!user?.isVip && !user?.isAdmin) {
            return res.status(403).json({ success: false, message: "Unauthorized: VIP or Admin access required" });
        }

        next();
    } catch (error) {
        console.error("Error in isVip middleware:", error);
        res.status(500).json({ success: false, message: "Internal server error" });
    }
};



// New endpoint to get user discount status for admin panel
export const getUserDiscountStatus = async (req, res) => {
    try {
      // Get the user ID from the URL parameter and convert to integer
      const { userId } = req.params;
      const userIdInt = parseInt(userId, 10);
      
      if (!userId || isNaN(userIdInt)) {
        return res.status(400).json({
          success: false,
          message: 'Valid user ID is required'
        });
      }
      
      // Check if the requesting user is an admin or VIP
      const requester = await prisma.user.findUnique({
        where: { id: req.user.id },
        select: { isAdmin: true, isVip: true }
      });
      
      if (!requester || (!requester.isAdmin && !requester.isVip)) {
        return res.status(403).json({
          success: false,
          message: 'Admin or Assistant access required'
        });
      }
      
      // Check discount eligibility for the target user
      const isDiscountUser = await checkDiscountEligibility(userIdInt); // Pass integer
      
      // Get rental count
      const rentalCount = await prisma.payment.count({
        where: {
          userId: userIdInt, // Use integer value
          paymentStatus: "completed"
        }
      });
      
      res.json({ 
        success: true, 
        isDiscount: isDiscountUser,
        rentalCount: rentalCount,
        nextDiscountAt: isDiscountUser ? null : 5 - rentalCount
      });
    } catch (error) {
      console.error('Error fetching user discount status:', error);
      res.status(500).json({ 
        success: false, 
        message: "Failed to fetch discount status" 
      });
    }
  };


        //    {****This is the logic to add movies on your own}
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
                    cast, 
                    rating,
                    trailer,
                    isAction,   
                    isDrama,     
                    isHorror,   
                    isComedy,   
                    rentPrice 
                } = req.body;
        
                const trailerUrl = trailer?.url || trailer || null;
        
                // Ensure only one category is true
                const categories = [isAction, isDrama, isHorror, isComedy];
                const categoryCount = categories.filter(Boolean).length;
        
                if (categoryCount > 1) {
                    return res.status(400).json({ 
                        success: false, 
                        message: "Only one category (Action, Drama, Horror, Comedy) can be selected at a time." 
                    });
                }

                const castData = Array.isArray(cast) ? cast : [];
        
                const processedData = {
                    title,
                    overview,
                    posterPath,
                    backdropPath,
                    releaseDate: new Date(releaseDate),
                    runtime: runtime === "" ? null : parseInt(runtime),
                    genres: genres.filter(genre => genre !== ""),
                    rating: rating === "" ? null : parseFloat(rating),
                    trailer: trailerUrl,
                    rentPrice: rentPrice === "" ? 0 : parseFloat(rentPrice),
                    isAction: !!isAction,  // Set to true or false
                    isDrama: !!isDrama,    
                    isHorror: !!isHorror,  
                    isComedy: !!isComedy,
                    cast: {
                        create: castData.map(member => ({
                            name: member.name,
                            role: member.role,
                            character: member.character || null,
                            profilePath: member.profilePath || null
                        }))
                    }  
                };
        
                const movie = await prisma.movie.create({
                    data: processedData,
                    include: {
                        cast: true
                    }
                });
        
                res.status(201).json({ success: true, movie });
            } catch (error) {
                console.error("Error in addMovie:", error);
                res.status(500).json({ 
                    success: false, 
                    message: "Internal server error",
                    error: error.message 
                });
            }
        };
        



      //    {****This is the logic to get movies on your own}
export const getCustomMovies = async (req, res) => {
    try {
        const movies = await prisma.movie.findMany({
            include: {
                cast: true
            },
            orderBy: { createdAt: 'desc' }
        });

        res.status(200).json({ success: true, movies });
    } catch (error) {
        res.status(500).json({ success: false, message: "Internal server error" });
    }
};

const updateMovie = async (req, res) => {
    const { id } = req.params;
    const { title, releaseDate, rating, genres, rentPrice, overview, cast, posterFile, trailerFile } = req.body;
  
    try {
      const movie = await Movie.findById(id);
      if (!movie) return res.status(404).json({ error: "Movie not found" });
  
      // Update movie data
      movie.title = title;
      movie.releaseDate = releaseDate;
      movie.rating = rating;
      movie.genres = genres.split(',').map((genre) => genre.trim());
      movie.rentPrice = rentPrice;
      movie.overview = overview;
      movie.cast = cast;
      movie.posterFile = posterFile;
      movie.trailerFile = trailerFile;
  
      await movie.save();
      res.status(200).json(movie);
    } catch (error) {
      res.status(500).json({ error: "Error updating movie" });
    }
  };
  

    //    {****This is the logic to delete movies on your own}
export const deleteMovie = async (req, res) => {
    try {
        const { id } = req.params;

        await prisma.castMember.deleteMany({
            where: {
                movies: {
                    some: {
                        id: parseInt(id)
                    }
                }
            }
        });
        
        await prisma.movie.delete({
            where: { id: parseInt(id) }
        });

        res.status(200).json({ success: true, message: "Movie deleted successfully" });
    } catch (error) {
        res.status(500).json({ success: false, message: "Internal server error" });
    }
};





     //    {****This is the logic to add series on your own}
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
                cast,
                trailer,
                isAction,   
                isDrama,     
                isHorror,   
                isComedy,  
                rentPrice 
            } = req.body;
    
            const trailerUrl = trailer?.url || trailer || null;
    
            // Ensure only one category is true
            const categories = [isAction, isDrama, isHorror, isComedy];
            const categoryCount = categories.filter(Boolean).length;
    
            if (categoryCount > 1) {
                return res.status(400).json({ 
                    success: false, 
                    message: "Only one category (Action, Drama, Horror, Comedy) can be selected at a time." 
                });
            }

            const castData = Array.isArray(cast) ? cast : [];
    
            const processedData = {
                title,
                overview,
                posterPath,
                backdropPath,
                firstAirDate: new Date(firstAirDate),
                lastAirDate: lastAirDate ? new Date(lastAirDate) : null,
                numberOfSeasons: parseInt(numberOfSeasons),
                numberOfEpisodes: parseInt(numberOfEpisodes),
                genres: genres.filter(genre => genre !== ""),
                rating: rating === "" ? null : parseFloat(rating),
                trailer: trailerUrl,
                rentPrice: rentPrice === "" ? 0 : parseFloat(rentPrice),
                isAction: !!isAction,
                isDrama: !!isDrama,
                isHorror: !!isHorror,
                isComedy: !!isComedy,
                cast: {
                    create: castData.map(member => ({
                        name: member.name,
                        role: member.role,
                        character: member.character || null,
                        profilePath: member.profilePath || null
                    }))
                }
            };
    
            const tvShow = await prisma.tvShow.create({
                data: processedData,
                include: {
                    cast: true
                }
            });
    
            res.status(201).json({ success: true, tvShow });
        } catch (error) {
            console.error("Error in addTvShow:", error);
            res.status(500).json({ 
                success: false, 
                message: "Internal server error",
                error: error.message 
            });
        }
    };
    


     //    {****This is the logic to get series on your own}
export const getCustomTvShows = async (req, res) => {
    try {
        const tvShows = await prisma.tvShow.findMany({
            include: {
                cast: true
            },
            orderBy: { createdAt: 'desc' }
        });

        res.status(200).json({ success: true, tvShows });
    } catch (error) {
        res.status(500).json({ success: false, message: "Internal server error" });
    }
};

const updateTvShow = async (req, res) => {
    const { id } = req.params;
    const { title, firstAirDate, lastAirDate, rating, genres, rentPrice, overview, cast, posterFile, backdropFile, trailerFile } = req.body;
  
    try {
      const tvShow = await TvShow.findById(id);
      if (!tvShow) return res.status(404).json({ error: "TV show not found" });
  
      // Update TV show data
      tvShow.title = title;
      tvShow.firstAirDate = firstAirDate;
      tvShow.lastAirDate = lastAirDate;
      tvShow.rating = rating;
      tvShow.genres = genres.split(',').map((genre) => genre.trim());
      tvShow.rentPrice = rentPrice;
      tvShow.overview = overview;
      tvShow.cast = cast;
      tvShow.posterFile = posterFile;
      tvShow.backdropFile = backdropFile;
      tvShow.trailerFile = trailerFile;
  
      await tvShow.save();
      res.status(200).json(tvShow);
    } catch (error) {
      res.status(500).json({ error: "Error updating TV show" });
    }
  };
  



     //    {****This is the logic to delete series on your own}

export const deleteTvShow = async (req, res) => {
    try {
        const { id } = req.params;

        await prisma.castMember.deleteMany({
            where: {
                tvShows: {
                    some: {
                        id: parseInt(id)
                    }
                }
            }
        });
        
        await prisma.tvShow.delete({
            where: { id: parseInt(id) }
        });

        res.status(200).json({ success: true, message: "TV Show deleted successfully" });
    } catch (error) {
        res.status(500).json({ success: false, message: "Internal server error" });
    }
};



export const getMovieById = async (req, res) => {
    try {
        const { id } = req.params;
        
        const movie = await prisma.movie.findUnique({
            where: { id: parseInt(id) },
            include: {
                cast: true 
            }
        });

        if (!movie) {
            return res.status(404).json({ success: false, message: "Movie not found" });
        }

        res.status(200).json({ success: true, movie });
    } catch (error) {
        console.error("Error in getMovieById:", error);
        res.status(500).json({ success: false, message: "Internal server error" });
    }
};

export const getTvShowById = async (req, res) => {
    try {
        const { id } = req.params;
        
        const tvShow = await prisma.tvShow.findUnique({
            where: { id: parseInt(id) },
            include: {
                cast: true // Include cast members
            }
        });

        if (!tvShow) {
            return res.status(404).json({ success: false, message: "TV Show not found" });
        }

        res.status(200).json({ success: true, tvShow });
    } catch (error) {
        console.error("Error in getTvShowById:", error);
        res.status(500).json({ success: false, message: "Internal server error" });
    }
};




export async function getSearchHistory(req, res) {
    try {
        // Fetch the user's search history directly from the database
        const user = await prisma.user.findUnique({
            where: { id: req.user.id },
            select: {
                searchHistory: true
            }
        });

        if (!user || !user.searchHistory) {
            return res.status(404).json({ success: false, message: "Search history not found" });
        }

        // Respond with the search history
        res.status(200).json({ success: true, content: user.searchHistory });
    } catch (error) {
        console.error("Error in getSearchHistory:", error.message);
        res.status(500).json({ success: false, message: "Internal Server Error" });
    }
}


export async function removeItemFromSearchHistory(req, res) {
    let { id } = req.params;

    id = parseInt(id);

    try {
        // Fetch the current search history
        const user = await prisma.user.findUnique({
            where: { id: req.user.id },
            select: { searchHistory: true },
        });

        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        // Filter out the item with the specified id
        const updatedSearchHistory = user.searchHistory.filter(item => item.id !== id);

        // Update the user's search history
        await prisma.user.update({
            where: { id: req.user.id },
            data: { searchHistory: updatedSearchHistory },
        });

        res.status(200).json({ success: true, message: "Item removed from search history" });
    } catch (error) {
        console.log("Error in removeItemFromSearchHistory controller: ", error.message);
        res.status(500).json({ success: false, message: "Internal server error" });
    }
}
