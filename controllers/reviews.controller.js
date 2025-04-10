import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();


export const addRating = async (req, res) => {
  try {
    const { mediaType, mediaId, value } = req.body;
    const userId = req.user.id;

    // Validate input
    if (!mediaType || !mediaId || !value) {
      return res.status(400).json({ success: false, message: "All fields are required" });
    }

    if (mediaType !== 'movie' && mediaType !== 'tvshow') {
      return res.status(400).json({ success: false, message: "Invalid media type" });
    }

    if (value < 1 || value > 5) {
      return res.status(400).json({ success: false, message: "Rating must be between 1 and 5" });
    }

    //Make sure that check if media exists, you get?
    let mediaExists = false;
    if (mediaType === 'movie') {
      mediaExists = await prisma.movie.findUnique({ where: { id: parseInt(mediaId) } });
    } else {
      mediaExists = await prisma.tvShow.findUnique({ where: { id: parseInt(mediaId) } });
    }

    if (!mediaExists) {
      return res.status(404).json({ success: false, message: `${mediaType} not found` });
    }

    //And also check if user already rated this media, you dey follow?
    const existingRating = await prisma.rating.findFirst({
      where: {
        userId: userId,
        mediaType: mediaType,
        ...(mediaType === 'movie' ? { movieId: parseInt(mediaId) } : { tvShowId: parseInt(mediaId) })
      }
    });

    let rating;
    if (existingRating) {
      // Update existing rating
      rating = await prisma.rating.update({
        where: { id: existingRating.id },
        data: { value: parseInt(value) }
      });
    } else {
      // Create new rating
      rating = await prisma.rating.create({
        data: {
          value: parseInt(value),
          userId: userId,
          mediaType: mediaType,
          ...(mediaType === 'movie' 
            ? { movieId: parseInt(mediaId) } 
            : { tvShowId: parseInt(mediaId) })
        }
      });
    }

    // Calculate and update average rating
    const avgRating = await calculateAverageRating(mediaType, parseInt(mediaId));

    return res.status(200).json({ 
      success: true, 
      message: "Rating submitted successfully", 
      rating,
      averageRating: avgRating 
    });
  } catch (error) {
    console.error("Error in addRating controller:", error.message);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};




export const getUserRating = async (req, res) => {
  try {
    const { mediaType, mediaId } = req.params;
    const userId = req.user.id;

    const rating = await prisma.rating.findFirst({
      where: {
        userId: userId,
        mediaType: mediaType,
        ...(mediaType === 'movie' 
          ? { movieId: parseInt(mediaId) } 
          : { tvShowId: parseInt(mediaId) })
      }
    });

    return res.status(200).json({ success: true, rating });
  } catch (error) {
    console.error("Error in getUserRating controller:", error.message);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};



export const getMediaRatings = async (req, res) => {
  try {
    const { mediaType, mediaId } = req.params;

    // Validate media type
    if (mediaType !== 'movie' && mediaType !== 'tvshow') {
      return res.status(400).json({ success: false, message: "Invalid media type" });
    }

    // Calculate average rating and count
    const ratings = await prisma.rating.findMany({
      where: {
        mediaType: mediaType,
        ...(mediaType === 'movie' 
          ? { movieId: parseInt(mediaId) } 
          : { tvShowId: parseInt(mediaId) })
      },
      select: {
        value: true,
        user: {
          select: {
            username: true,
            image: true
          }
        },
        createdAt: true
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    const avgRating = ratings.length > 0 
      ? ratings.reduce((acc, curr) => acc + curr.value, 0) / ratings.length 
      : 0;

    return res.status(200).json({ 
      success: true, 
      ratings,
      averageRating: parseFloat(avgRating.toFixed(1)),
      totalRatings: ratings.length
    });
  } catch (error) {
    console.error("Error in getMediaRatings controller:", error.message);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};



export const deleteRating = async (req, res) => {
  try {
    const { mediaType, mediaId } = req.params;
    const userId = req.user.id;

    const rating = await prisma.rating.findFirst({
      where: {
        userId: userId,
        mediaType: mediaType,
        ...(mediaType === 'movie' 
          ? { movieId: parseInt(mediaId) } 
          : { tvShowId: parseInt(mediaId) })
      }
    });

    if (!rating) {
      return res.status(404).json({ success: false, message: "Rating not found" });
    }

    await prisma.rating.delete({
      where: { id: rating.id }
    });

    // Recalculate average rating
    const avgRating = await calculateAverageRating(mediaType, parseInt(mediaId));

    return res.status(200).json({ 
      success: true, 
      message: "Rating deleted successfully",
      averageRating: avgRating 
    });
  } catch (error) {
    console.error("Error in deleteRating controller:", error.message);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};




// Helper function to calculate and update average rating, now baebae, if you like put this logic in a separate file and import it here
const calculateAverageRating = async (mediaType, mediaId) => {
  const ratings = await prisma.rating.findMany({
    where: {
      mediaType: mediaType,
      ...(mediaType === 'movie' ? { movieId: mediaId } : { tvShowId: mediaId })
    },
    select: { value: true }
  });

  const avgRating = ratings.length > 0 
    ? ratings.reduce((acc, curr) => acc + curr.value, 0) / ratings.length 
    : 0;
  
  // Update the media with the new average rating
  if (mediaType === 'movie') {
    await prisma.movie.update({
      where: { id: mediaId },
      data: { rating: parseFloat(avgRating.toFixed(1)) }
    });
  } else {
    await prisma.tvShow.update({
      where: { id: mediaId },
      data: { rating: parseFloat(avgRating.toFixed(1)) }
    });
  }

  return parseFloat(avgRating.toFixed(1));
};


// export const getMultipleUserRatings = async (req, res) => {
//   try {
//     const { mediaType, mediaId } = req.params;
//     const { userIds } = req.query;

//     if (!userIds) {
//       return res.status(400).json({ success: false, message: "User IDs are required" });
//     }

//     // Convert the comma-separated string to an array of user IDs
//     const userIdsArray = userIds.split(',');

//     // Validate media type
//     if (mediaType !== 'movie' && mediaType !== 'tvshow') {
//       return res.status(400).json({ success: false, message: "Invalid media type" });
//     }

//     // Fetch ratings for all specified users
//     const ratings = await prisma.rating.findMany({
//       where: {
//         userId: { in: userIdsArray },
//         mediaType: mediaType,
//         ...(mediaType === 'movie' 
//           ? { movieId: parseInt(mediaId) } 
//           : { tvShowId: parseInt(mediaId) })
//       },
//       select: {
//         userId: true,
//         value: true
//       }
//     });

//     return res.status(200).json({ 
//       success: true, 
//       ratings
//     });
//   } catch (error) {
//     console.error("Error in getMultipleUserRatings controller:", error.message);
//     return res.status(500).json({ success: false, message: "Internal server error" });
//   }
// };


export const getMultipleUserRatings = async (req, res) => {
  try {
    const { mediaType, mediaId } = req.params;
    const { userIds } = req.query;

    if (!userIds) {
      return res.status(400).json({ success: false, message: "User IDs are required" });
    }

    // Convert the comma-separated string to an array of user IDs
    // AND convert each string to an integer
    const userIdsArray = userIds.split(',').map(id => parseInt(id));

    // Validate media type
    if (mediaType !== 'movie' && mediaType !== 'tvshow') {
      return res.status(400).json({ success: false, message: "Invalid media type" });
    }

    // Fetch ratings for all specified users
    const ratings = await prisma.rating.findMany({
      where: {
        userId: { in: userIdsArray },
        mediaType: mediaType,
        ...(mediaType === 'movie' 
          ? { movieId: parseInt(mediaId) } 
          : { tvShowId: parseInt(mediaId) })
      },
      select: {
        userId: true,
        value: true
      }
    });

    return res.status(200).json({ 
      success: true, 
      ratings
    });
  } catch (error) {
    console.error("Error in getMultipleUserRatings controller:", error.message);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};



// ======================
// COMMENT CONTROLLERS
// ======================

export const addComment = async (req, res) => {
  try {
    const { mediaType, mediaId, content } = req.body;
    const userId = req.user.id;

    // Validate input
    if (!mediaType || !mediaId || !content) {
      return res.status(400).json({ success: false, message: "All fields are required" });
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

    // Create new comment
    const comment = await prisma.comment.create({
      data: {
        content,
        userId,
        mediaType,
        ...(mediaType === 'movie' 
          ? { movieId: parseInt(mediaId) } 
          : { tvShowId: parseInt(mediaId) })
      },
      include: {
        user: {
          select: {
            username: true,
            image: true
          }
        }
      }
    });

    return res.status(201).json({ 
      success: true, 
      message: "Comment added successfully", 
      comment 
    });
  } catch (error) {
    console.error("Error in addComment controller:", error.message);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};



export const getMediaComments = async (req, res) => {
  try {
    const { mediaType, mediaId } = req.params;

    // Validate media type
    if (mediaType !== 'movie' && mediaType !== 'tvshow') {
      return res.status(400).json({ success: false, message: "Invalid media type" });
    }

    const comments = await prisma.comment.findMany({
      where: {
        mediaType: mediaType,
        ...(mediaType === 'movie' 
          ? { movieId: parseInt(mediaId) } 
          : { tvShowId: parseInt(mediaId) })
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            image: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    return res.status(200).json({ 
      success: true, 
      comments,
      totalComments: comments.length
    });
  } catch (error) {
    console.error("Error in getMediaComments controller:", error.message);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};



export const updateComment = async (req, res) => {
  try {
    const { id } = req.params;
    const { content } = req.body;
    const userId = req.user.id;

    // Validate input
    if (!content) {
      return res.status(400).json({ success: false, message: "Comment content is required" });
    }

    // Check if comment exists and belongs to user
    const comment = await prisma.comment.findUnique({
      where: { id: parseInt(id) }
    });

    if (!comment) {
      return res.status(404).json({ success: false, message: "Comment not found" });
    }

    if (comment.userId !== userId) {
      return res.status(403).json({ success: false, message: "Unauthorized: You can only edit your own comments" });
    }

    // Update comment
    const updatedComment = await prisma.comment.update({
      where: { id: parseInt(id) },
      data: { content },
      include: {
        user: {
          select: {
            username: true,
            image: true
          }
        }
      }
    });

    return res.status(200).json({ 
      success: true, 
      message: "Comment updated successfully", 
      comment: updatedComment 
    });
  } catch (error) {
    console.error("Error in updateComment controller:", error.message);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};



export const deleteComment = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const user = await prisma.user.findUnique({ where: { id: userId } });
    const isAdmin = user.isAdmin;

    // Check if comment exists
    const comment = await prisma.comment.findUnique({
      where: { id: parseInt(id) }
    });

    if (!comment) {
      return res.status(404).json({ success: false, message: "Comment not found" });
    }

    // Check if user is the comment owner or an admin
    if (comment.userId !== userId && !isAdmin) {
      return res.status(403).json({ success: false, message: "Unauthorized: You can only delete your own comments" });
    }

    // Delete comment
    await prisma.comment.delete({
      where: { id: parseInt(id) }
    });

    return res.status(200).json({ 
      success: true, 
      message: "Comment deleted successfully" 
    });
  } catch (error) {
    console.error("Error in deleteComment controller:", error.message);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};