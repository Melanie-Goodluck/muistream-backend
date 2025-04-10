import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Add a favorite
export const addFavorite = async (req, res) => {
  try {
    const { mediaType, mediaId } = req.body;
    const userId = req.user.id;

    // Validate input
    if (!mediaType || !mediaId) {
      return res.status(400).json({ success: false, message: "Media type and ID are required" });
    }

    if (mediaType !== 'movie' && mediaType !== 'tvshow') {
      return res.status(400).json({ success: false, message: "Invalid media type" });
    }

    // Check if media exists
    let mediaExists = false;
    if (mediaType === 'movie') {
      mediaExists = await prisma.movie.findUnique({ where: { id: parseInt(mediaId) } });
    } else {
      mediaExists = await prisma.tvShow.findUnique({ where: { id: parseInt(mediaId) } });
    }

    if (!mediaExists) {
      return res.status(404).json({ success: false, message: `${mediaType} not found` });
    }

    // Check if already favorited
    const existingFavorite = await prisma.favorite.findFirst({
      where: {
        userId: userId,
        mediaType: mediaType,
        ...(mediaType === 'movie' ? { movieId: parseInt(mediaId) } : { tvShowId: parseInt(mediaId) })
      }
    });

    if (existingFavorite) {
      return res.status(400).json({ success: false, message: "Already added to favorites" });
    }

    // Add to favorites
    const favorite = await prisma.favorite.create({
      data: {
        userId: userId,
        mediaType: mediaType,
        ...(mediaType === 'movie' 
          ? { movieId: parseInt(mediaId) } 
          : { tvShowId: parseInt(mediaId) })
      },
      include: {
        movie: mediaType === 'movie' ? {
          select: {
            id: true,
            title: true,
            posterPath: true
          }
        } : undefined,
        tvShow: mediaType === 'tvshow' ? {
          select: {
            id: true,
            title: true,
            posterPath: true
          }
        } : undefined
      }
    });

    return res.status(201).json({ 
      success: true, 
      message: "Added to favorites", 
      favorite 
    });
  } catch (error) {
    console.error("Error in addFavorite controller:", error.message);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};



// Remove from favorites
export const removeFavorite = async (req, res) => {
  try {
    const { mediaType, mediaId } = req.params;
    const userId = req.user.id;

    // Validate media type
    if (mediaType !== 'movie' && mediaType !== 'tvshow') {
      return res.status(400).json({ success: false, message: "Invalid media type" });
    }

    // Find the favorite
    const favorite = await prisma.favorite.findFirst({
      where: {
        userId: userId,
        mediaType: mediaType,
        ...(mediaType === 'movie' 
          ? { movieId: parseInt(mediaId) } 
          : { tvShowId: parseInt(mediaId) })
      }
    });

    if (!favorite) {
      return res.status(404).json({ success: false, message: "Favorite not found" });
    }

    // Remove from favorites
    await prisma.favorite.delete({
      where: { id: favorite.id }
    });

    return res.status(200).json({ 
      success: true, 
      message: "Removed from favorites" 
    });
  } catch (error) {
    console.error("Error in removeFavorite controller:", error.message);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};



// Check if a media is favorited by the user
export const checkFavorite = async (req, res) => {
  try {
    const { mediaType, mediaId } = req.params;
    const userId = req.user.id;

    // Validate media type
    if (mediaType !== 'movie' && mediaType !== 'tvshow') {
      return res.status(400).json({ success: false, message: "Invalid media type" });
    }

    // Check if favorited
    const favorite = await prisma.favorite.findFirst({
      where: {
        userId: userId,
        mediaType: mediaType,
        ...(mediaType === 'movie' 
          ? { movieId: parseInt(mediaId) } 
          : { tvShowId: parseInt(mediaId) })
      }
    });

    return res.status(200).json({ 
      success: true, 
      isFavorite: !!favorite 
    });
  } catch (error) {
    console.error("Error in checkFavorite controller:", error.message);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};



// Get all favorites for a user
export const getUserFavorites = async (req, res) => {
  try {
    const userId = req.params.userId ? parseInt(req.params.userId) : req.user.id;
    
    // Fetch all favorites
    const favorites = await prisma.favorite.findMany({
      where: { userId: userId },
      include: {
        movie: {
          select: {
            id: true,
            title: true,
            overview: true,
            posterPath: true,
            releaseDate: true,
            rating: true,
            genres: true
          }
        },
        tvShow: {
          select: {
            id: true,
            title: true,
            overview: true,
            posterPath: true,
            firstAirDate: true,
            rating: true,
            genres: true,
            numberOfSeasons: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    // Process the response to make it more frontend-friendly
    const processedFavorites = favorites.map(fav => {
      const mediaDetails = fav.mediaType === 'movie' ? fav.movie : fav.tvShow;
      return {
        id: fav.id,
        mediaType: fav.mediaType,
        mediaId: fav.mediaType === 'movie' ? fav.movieId : fav.tvShowId,
        title: mediaDetails?.title,
        overview: mediaDetails?.overview,
        posterPath: mediaDetails?.posterPath,
        releaseDate: fav.mediaType === 'movie' ? mediaDetails?.releaseDate : mediaDetails?.firstAirDate,
        rating: mediaDetails?.rating,
        genres: mediaDetails?.genres,
        ...(fav.mediaType === 'tvshow' && { numberOfSeasons: mediaDetails?.numberOfSeasons }),
        createdAt: fav.createdAt
      };
    });

    // Split by media type if requested
    const { groupByType } = req.query;
    let response = { success: true };
    
    if (groupByType === 'true') {
      response.movies = processedFavorites.filter(f => f.mediaType === 'movie');
      response.tvShows = processedFavorites.filter(f => f.mediaType === 'tvshow');
    } else {
      response.favorites = processedFavorites;
    }
    
    return res.status(200).json(response);
  } catch (error) {
    console.error("Error in getUserFavorites controller:", error.message);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};