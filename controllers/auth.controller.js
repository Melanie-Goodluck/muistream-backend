import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { generateTokenAndSetCookie } from '../utils/generateToken.js';
import transporter from '../config/nodemailer.js';
import { v4 as uuidv4 } from 'uuid';

const prisma = new PrismaClient();


export async function signup(req, res) {
  try {
      const { email, password, username } = req.body;

      // Validate input fields PLAIN
      if (!email || !password || !username) {
          return res.status(400).json({ success: false, message: "All fields are required" });
      }

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
          return res.status(400).json({ success: false, message: "Invalid email address" });
      }

      if (password.length < 6) {
          return res.status(400).json({ success: false, message: "Password must be at least 6 characters" });
      }

      // Check if email already exists
      const existingUserByEmail = await prisma.user.findUnique({
          where: { email: email }
      });
      if (existingUserByEmail) {
          return res.status(400).json({ success: false, message: "Email already exists" });
      }

      // Check if username already exists
      const existingUserByUsername = await prisma.user.findUnique({
          where: { username: username }
      });
      if (existingUserByUsername) {
          return res.status(400).json({ success: false, message: "Username already exists" });
      }

      // Choose a random profile picture
      const PROFILE_PICS = ["/avatar1.png", "/avatar2.png", "/avatar3.png"];
      const image = PROFILE_PICS[Math.floor(Math.random() * PROFILE_PICS.length)];

      // Hash the password
      const hashedPassword = await bcrypt.hash(password, 10);
      
      // Generate a verification token
      const verificationToken = uuidv4();

      // Create a new user in the database
      const newUser = await prisma.user.create({
          data: {
              email: email,
              username: username,
              password: hashedPassword,
              verificationToken: verificationToken,
              image: image,
              isVerified: false // Add this field to track email verification status
          },
      });

      // Generate JWT token and set cookie
      generateTokenAndSetCookie(newUser.id, res);

      // Send verification email
      const verificationUrl = `${process.env.FRONTEND_URL}/api/email/verify/${verificationToken}`;
      const mailOptions = {
          from: process.env.EMAIL_USER || 'Movie Rental App <noreply@movierental.com>',
          to: email,
          subject: 'Movie Rental App - Verify Your Email',
          html: `
              <div style="max-width: 600px; margin: 0 auto; padding: 20px; font-family: Arial, sans-serif;">
                  <h2>Welcome to Movie Rental App!</h2>
                  <p>Thanks for signing up. Please verify your email address by clicking the button below:</p>
                  <div style="text-align: center; margin: 30px 0;">
                      <a href="${verificationUrl}" style="background-color: #4CAF50; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Verify Email</a>
                  </div>
                  <p>If the button doesn't work, you can copy and paste this link into your browser:</p>
                  <p>${verificationUrl}</p>
                  <p>This link will expire in 24 hours.</p>
              </div>
          `,
          text: `Please click the following link to verify your email: ${verificationUrl}` // Plain text fallback
      };
      
      await transporter.sendMail(mailOptions);

      // Remove password from the response
      return res.status(201).json({
          success: true,
          message: "User created successfully. Please check your email to verify your account.",
          user: {
              ...newUser,
              password: undefined
          },
      });
     
  } catch (error) {
      console.error("Error in signup controller:", error.message);
      res.status(500).json({ success: false, message: "Internal server error" });
  }
}

// Add these functions to your auth.controller.js file

export async function verifyEmail(req, res) {
  try {
    const { token } = req.params;
    
    if (!token) {
      return res.status(400).json({ success: false, message: "Verification token is required" });
    }

    // Find user with this verification token
    const user = await prisma.user.findFirst({
      where: { verificationToken: token }
    });

    if (!user) {
      return res.status(404).json({ 
        success: false, 
        message: "Invalid verification token or user already verified" 
      });
    }

    // Update user to be verified and clear the verification token
    await prisma.user.update({
      where: { id: user.id },
      data: {
        isVerified: true,
        verificationToken: null // Clear the token after use
      }
    });

    return res.status(200).json({ 
      success: true, 
      message: "Email verified successfully. You can now log in." 
    });
  } catch (error) {
    console.error("Error in verifyEmail controller:", error.message);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
}

export async function resendVerificationEmail(req, res) {
  try {
    const { email } = req.body;
    
    if (!email) {
      return res.status(400).json({ success: false, message: "Email is required" });
    }
    
    const user = await prisma.user.findUnique({
      where: { email }
    });
    
    if (!user) {
      // For security reasons, always return success even if email doesn't exist
      return res.status(200).json({ 
        success: true, 
        message: "If your email exists in our system, a verification link has been sent" 
      });
    }
    
    if (user.isVerified) {
      return res.status(400).json({ success: false, message: "Email is already verified" });
    }
    
    // Generate a new verification token
    const verificationToken = uuidv4();
    
    // Update user with new token
    await prisma.user.update({
      where: { id: user.id },
      data: { verificationToken }
    });
    
    // Send verification email
    const verificationUrl = `${process.env.FRONTEND_URL}/api/email/verify/${verificationToken}`;
    const mailOptions = {
      from: process.env.EMAIL_USER || 'Movie Rental App <noreply@movierental.com>',
      to: email,
      subject: 'Movie Rental App - Verify Your Email',
      html: `
          <div style="max-width: 600px; margin: 0 auto; padding: 20px; font-family: Arial, sans-serif;">
              <h2>Welcome to Movie Rental App!</h2>
              <p>Please verify your email address by clicking the button below:</p>
              <div style="text-align: center; margin: 30px 0;">
                  <a href="${verificationUrl}" style="background-color: #4CAF50; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Verify Email</a>
              </div>
              <p>If the button doesn't work, you can copy and paste this link into your browser:</p>
              <p>${verificationUrl}</p>
              <p>This link will expire in 24 hours.</p>
          </div>
      `,
      text: `Please click the following link to verify your email: ${verificationUrl}` // Plain text fallback
    };
    
    await transporter.sendMail(mailOptions);
    
    return res.status(200).json({
      success: true,
      message: "If your email exists in our system, a verification link has been sent"
    });
  } catch (error) {
    console.error("Error in resendVerificationEmail controller:", error.message);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
}

// Update the login function to check for verification status
export async function login(req, res) {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ success: false, message: "All fields are required" });
        }
        
        const user = await prisma.user.findUnique({
            where: { email: email }
        });
        
        if (!user) {
            return res.status(404).json({ success: false, message: "Invalid credentials" });
        }

        // Check if the user has verified their email
        if (!user.isVerified) {
            return res.status(401).json({ 
                success: false, 
                message: "Please verify your email before logging in" 
            });
        }

        const isPasswordCorrect = await bcrypt.compare(password, user.password);
        if (!isPasswordCorrect) {
            return res.status(404).json({ success: false, message: "Invalid credentials" });
        }
        
        generateTokenAndSetCookie(user.id, res);
        
        return res.status(201).json({
            success: true,
            user: {
                ...user,
                password: ""
            },
        });
    } catch (error) {
        console.error("Error in login controller:", error.message);
        res.status(500).json({ success: false, message: "Internal server error" });
    }
}

export async function logout(req, res) {
    try {
        res.clearCookie("jwt-movie");
        res.status(200).json({ success: true, message: "Logged out successfully" });
    } catch (error) {
        console.error("Error in logout controller:", error.message);
        res.status(500).json({ success: false, message: "Internal server error" });
        
    }
}

export async function authCheck(req, res) {
  try {
      console.log("req.user:", req.user);
      
      // If there's no user attached to the request
      if (!req.user || !req.user.id) {
          return res.status(401).json({ success: false, message: "Unauthorized" });
      }
      
      // Fetch the complete user data from the database
      const user = await prisma.user.findUnique({
          where: { id: req.user.id },
          select: {
              id: true,
              username: true,
              email: true,
              image: true,
              isAdmin: true,
              isVip: true,
              createdAt: true,
              updatedAt: true
          }
      });
      
      if (!user) {
          return res.status(404).json({ success: false, message: "User not found" });
      }
      
      return res.status(200).json({ success: true, user });
  } catch (error) {
      console.log("Error in authCheck controller:", error.message);
      res.status(500).json({ success: false, message: "Internal server error" });
  }
}


// {*****New functions to get users for admin use only}

export async function getAllUsers(req, res) {
    try {
        const users = await prisma.user.findMany({
            select: {
                id: true,
                username: true,
                email: true,
                image: true,
                isAdmin: true,
                isVip: true,
                createdAt: true,
                updatedAt: true,
                
            },
            orderBy: {
                createdAt: 'desc'
            }
        });

        res.status(200).json({ success: true, users });
    } catch (error) {
        console.error("Error in getAllUsers controller:", error.message);
        res.status(500).json({ success: false, message: "Internal server error" });
    }
}

export async function deleteUser(req, res) {
    try {
        const { id } = req.params;
        
        // {*****Check if user exists first }
        const user = await prisma.user.findUnique({
            where: { id: parseInt(id) }
        });

        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        // {*** This logic will prevent deleting admin users}
        if (user.isAdmin) {
            return res.status(403).json({ success: false, message: "Cannot delete admin users" });
        }

        // {*** After all the checks then you can delete the user}
        await prisma.user.delete({
            where: { id: parseInt(id) }
        });

        res.status(200).json({ success: true, message: "User deleted successfully" });
    } catch (error) {
        console.error("Error in deleteUser controller:", error.message);
        res.status(500).json({ success: false, message: "Internal server error" });
    }
}


export async function updateUserProfile(req, res) {
    try {
      const user = req.user; // User will be attached by protectRoute middleware
      
      if (!user) {
        return res.status(401).json({ success: false, message: "Unauthorized" });
      }
  
      const { username, image } = req.body;
      const updateData = {};
  
      // Update username if provided
      if (username) {
        // Check if username is already taken
        const existingUser = await prisma.user.findUnique({
          where: { username }
        });
  
        if (existingUser && existingUser.id !== user.id) {
          return res.status(400).json({ success: false, message: "Username already exists" });
        }
  
        updateData.username = username;
      }
  
      // Update profile image if provided
      if (image) {
        updateData.image = image;
      }
  
      // If nothing to update
      if (Object.keys(updateData).length === 0) {
        return res.status(400).json({ success: false, message: "No update data provided" });
      }
  
      // Update the user
      const updatedUser = await prisma.user.update({
        where: { id: user.id },
        data: updateData,
        select: {
          id: true,
          username: true,
          email: true,
          image: true,
          isAdmin: true,
          createdAt: true,
          updatedAt: true
        }
      });
  
      return res.status(200).json({ success: true, user: updatedUser });
    } catch (error) {
      console.error("Error updating profile:", error.message);
      return res.status(500).json({ success: false, message: "Internal server error" });
    }
  }
  
  export async function updateUserPassword(req, res) {
    try {
      const user = req.user; 
      
      if (!user) {
        return res.status(401).json({ success: false, message: "Unauthorized" });
      }
  
      const { currentPassword, newPassword } = req.body;
  
      
      if (!currentPassword || !newPassword) {
        return res.status(400).json({ success: false, message: "Current password and new password are required" });
      }
  
      if (newPassword.length < 6) {
        return res.status(400).json({ success: false, message: "Password must be at least 6 characters" });
      }
  
      // Verify current password
      const fullUser = await prisma.user.findUnique({
        where: { id: user.id }
      });
  
      const isPasswordCorrect = await bcrypt.compare(currentPassword, fullUser.password);
      if (!isPasswordCorrect) {
        return res.status(400).json({ success: false, message: "Current password is incorrect" });
      }
  
      // Hash the new password
      const hashedPassword = await bcrypt.hash(newPassword, 10);
  
      // Update the password
      await prisma.user.update({
        where: { id: user.id },
        data: { password: hashedPassword }
      });
  
      return res.status(200).json({ success: true, message: "Password updated successfully" });
    } catch (error) {
      console.error("Error updating password:", error.message);
      return res.status(500).json({ success: false, message: "Internal server error" });
    }
  }
  
  export async function getUserRentals(req, res) {
    try {
      const user = req.user;
      
      if (!user) {
        return res.status(401).json({ success: false, message: "Unauthorized" });
      }
  
      // Get user's rentals with movie/tvshow data
      const userRentals = await prisma.payment.findMany({
        where: {
          userId: user.id,
          paymentStatus: "completed", // Only get completed rentals
        },
        include: {
          movie: {
            select: {
              title: true,
            }
          },
          tvShow: {
            select: {
              title: true,
            }
          }
        },
        orderBy: {
          createdAt: "desc"
        }
      });
  
      // Format the rentals for the frontend
      const formattedRentals = userRentals.map(rental => {
        return {
          id: rental.id,
          title: rental.mediaType === "movie" ? rental.movie?.title : rental.tvShow?.title,
          mediaType: rental.mediaType,
          amount: rental.amount,
          paymentMethod: rental.paymentMethod,
          rentalStartDate: rental.rentalStartDate,
          rentalEndDate: rental.rentalEndDate,
          createdAt: rental.createdAt
        };
      });
  
      return res.status(200).json({ success: true, rentals: formattedRentals });
    } catch (error) {
      console.error("Error fetching user rentals:", error.message);
      return res.status(500).json({ success: false, message: "Internal server error" });
    }
  }


  export async function deleteUserRental(req, res) {
    try {
      const user = req.user;
      const { rentalId } = req.params;
      
      if (!user) {
        return res.status(401).json({ success: false, message: "Unauthorized" });
      }
      
      // Parse rentalId as an integer
      const rentalIdInt = parseInt(rentalId, 10);
      
      // Check if the rental exists and belongs to the user
      const rental = await prisma.payment.findFirst({
        where: {
          id: rentalIdInt,
          userId: user.id,
        },
      });
      
      if (!rental) {
        return res.status(404).json({ success: false, message: "Rental not found or not owned by user" });
      }
      
      // Delete the rental
      await prisma.payment.delete({
        where: {
          id: rentalIdInt,
        },
      });
      
      return res.status(200).json({ success: true, message: "Rental deleted successfully" });
    } catch (error) {
      console.error("Error deleting user rental:", error.message);
      return res.status(500).json({ success: false, message: "Internal server error" });
    }
  }

  export const updateVipStatus = async (req, res) => {
    try {
        const { userId } = req.params;
        const { isVip } = req.body;

        // Verify the requesting user is an admin (though the isAdmin middleware should have caught this)
        if (!req.user.isAdmin) {
            return res.status(403).json({ 
                success: false, 
                message: "Unauthorized: Only admins can update VIP status" 
            });
        }

        // Check if the target user exists
        const targetUser = await prisma.user.findUnique({
            where: { id: parseInt(userId) },
            select: { id: true, isAdmin: true }
        });

        if (!targetUser) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        // Prevent modifying an admin's VIP status
        if (targetUser.isAdmin) {
            return res.status(400).json({ 
                success: false, 
                message: "Cannot modify VIP status of an admin user" 
            });
        }

        // Update the user's VIP status
        const updatedUser = await prisma.user.update({
            where: { id: parseInt(userId) },
            data: { isVip: Boolean(isVip) },
            select: { id: true, username: true, email: true, isVip: true, isAdmin: true }
        });

        res.status(200).json({ 
            success: true, 
            message: `User VIP status ${isVip ? 'granted' : 'revoked'} successfully`,
            user: updatedUser
        });
    } catch (error) {
        console.error("Error in updateVipStatus:", error);
        res.status(500).json({ success: false, message: "Internal server error" });
    }
};



export async function refreshUserSession(req, res) {
  try {
      if (!req.user || !req.user.id) {
          return res.status(401).json({ success: false, message: "Unauthorized" });
      }
      
      const user = await prisma.user.findUnique({
          where: { id: req.user.id },
          select: {
              id: true,
              username: true,
              email: true,
              image: true,
              isAdmin: true,
              isVip: true,
              createdAt: true,
              updatedAt: true
          }
      });
      
      if (!user) {
          return res.status(404).json({ success: false, message: "User not found" });
      }
      
      // Regenerate token with updated user info
      generateTokenAndSetCookie(user.id, res);
      
      return res.status(200).json({ success: true, user });
  } catch (error) {
      console.error("Error refreshing user session:", error.message);
      return res.status(500).json({ success: false, message: "Internal server error" });
  }
}


export const getUserProfile = async (req, res) => {
  try {
    const { username } = req.params;
    
    const user = await prisma.user.findUnique({
      where: { username },
      select: {
        id: true,
        username: true,
        image: true,
        isVip: true,
        createdAt: true,
        _count: {
          select: {
            ratings: true,
            comments: true,
            favorites: true
          }
        }
      }
    });
    
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }
    
    // Get recent favorites
    const recentFavorites = await prisma.favorite.findMany({
      where: { userId: user.id },
      take: 6,
      orderBy: { createdAt: 'desc' },
      include: {
        movie: {
          select: {
            id: true,
            title: true,
            posterPath: true
          }
        },
        tvShow: {
          select: {
            id: true,
            title: true,
            posterPath: true
          }
        }
      }
    });
    
    // Process favorites for frontend
    const processedFavorites = recentFavorites.map(fav => ({
      mediaType: fav.mediaType,
      mediaId: fav.mediaType === 'movie' ? fav.movieId : fav.tvShowId,
      title: fav.mediaType === 'movie' ? fav.movie?.title : fav.tvShow?.title,
      posterPath: fav.mediaType === 'movie' ? fav.movie?.posterPath : fav.tvShow?.posterPath
    }));
    
    return res.status(200).json({
      success: true,
      user: {
        ...user,
        recentFavorites: processedFavorites
      }
    });
  } catch (error) {
    console.error("Error in getUserProfile controller:", error.message);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const getAllUsersRentalStatus = async (req, res) => {
  try {
      // Get all users with their rental information
      const users = await prisma.user.findMany({
          select: {
              id: true,
              username: true,
              email: true,
              isVip: true,
              isAdmin: true,
              createdAt: true,
              payments: {
                  where: {
                      paymentStatus: "completed"
                  },
                  orderBy: {
                      rentalEndDate: 'desc'
                  },
                  select: {
                      id: true,
                      amount: true,
                      mediaType: true,
                      movieId: true,
                      tvShowId: true,
                      rentalStartDate: true,
                      rentalEndDate: true,
                      discountApplied: true,
                      paymentMethod: true,
                      createdAt: true,
                      movie: {
                          select: {
                              title: true,
                              posterPath: true
                          }
                      },
                      tvShow: {
                          select: {
                              title: true,
                              posterPath: true
                          }
                      }
                  }
              },
              _count: {
                  select: {
                      payments: {
                          where: {
                              paymentStatus: "completed"
                          }
                      }
                  }
              }
          }
      });

      // Process the data to format it for the frontend
      const usersWithRentalStatus = users.map(user => {
          // Get active rentals (rentalEndDate > current date)
          const activeRentals = user.payments.filter(payment => 
              payment.rentalEndDate > new Date()
          );
          
          // Get expired rentals (rentalEndDate <= current date)
          const expiredRentals = user.payments.filter(payment => 
              payment.rentalEndDate <= new Date()
          );
          
          // Format the rentals to include title and media info
          const formatRental = rental => ({
              id: rental.id,
              title: rental.mediaType === 'movie' ? rental.movie?.title : rental.tvShow?.title,
              posterPath: rental.mediaType === 'movie' ? rental.movie?.posterPath : rental.tvShow?.posterPath,
              mediaType: rental.mediaType,
              mediaId: rental.mediaType === 'movie' ? rental.movieId : rental.tvShowId,
              amount: rental.amount,
              rentalStartDate: rental.rentalStartDate,
              rentalEndDate: rental.rentalEndDate,
              discountApplied: rental.discountApplied || false,
              paymentMethod: rental.paymentMethod,
              createdAt: rental.createdAt
          });

          return {
              id: user.id,
              username: user.username,
              email: user.email,
              isVip: user.isVip,
              isAdmin: user.isAdmin,
              createdAt: user.createdAt,
              totalRentals: user._count.payments,
              activeRentals: activeRentals.length,
              expiredRentals: expiredRentals.length,
              rentals: {
                  active: activeRentals.map(formatRental),
                  expired: expiredRentals.map(formatRental)
              },
              // Optional: Add last rental information if available
              lastRental: user.payments.length > 0 ? formatRental(user.payments[0]) : null,
          };
      });

      res.json({
          success: true,
          totalUsers: usersWithRentalStatus.length,
          users: usersWithRentalStatus
      });
  } catch (error) {
      console.error('Error fetching all users rental status:', error);
      res.status(500).json({
          success: false,
          message: "Failed to fetch users rental status"
      });
  }
};