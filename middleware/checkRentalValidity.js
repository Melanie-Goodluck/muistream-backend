// New middleware to check rental validity
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();


export const checkRentalValidity = async (req, res, next) => {
    try {
        const { mediaId, mediaType } = req.params;

        // Find the latest valid payment for this media
        const payment = await prisma.payment.findFirst({
            where: {
                OR: [
                    { movieId: parseInt(mediaId) },
                    { tvShowId: parseInt(mediaId) }
                ],
                mediaType: mediaType,
                paymentStatus: "completed",
                rentalEndDate: { gt: new Date() }
            },
            orderBy: { rentalEndDate: 'desc' }
        });

        if (!payment) {
            return res.status(403).json({
                success: false,
                message: "Rental has expired. Please renew to access content."
            });
        }

        next();
    } catch (error) {
        console.error('Rental validity check error:', error);
        res.status(500).json({ 
            success: false, 
            message: "Error checking rental validity" 
        });
    }
};




// export const checkDiscountEligibility = async (userId) => {
//     try {
//       // Count completed payments (rentals) for this user
//       const rentalCount = await prisma.payment.count({
//         where: {
//           userId: userId,
//           paymentStatus: "completed"
//         }
//       });
  
//       // If the user has 5 or more rentals, they should have discount status
//       const shouldHaveDiscount = rentalCount >= 5;
  
//       // Get current user status
//       const user = await prisma.user.findUnique({
//         where: { id: userId },
//         select: { isDiscount: true }
//       });
  
//       // Update user status if it doesn't match what it should be
//       if (user && user.isDiscount !== shouldHaveDiscount) {
//         await prisma.user.update({
//           where: { id: userId },
//           data: { isDiscount: shouldHaveDiscount }
//         });
        
//         return shouldHaveDiscount;
//       }
      
//       return user ? user.isDiscount : false;
//     } catch (error) {
//       console.error("Error checking discount eligibility:", error);
//       return false;
//     }
//   };


export const checkDiscountEligibility = async (userId) => {
  try {
    // Convert userId to an integer
    const userIdInt = parseInt(userId, 10);
    
    // Check if the conversion is valid
    if (isNaN(userIdInt)) {
      throw new Error(`Invalid userId: ${userId}`);
    }
    
    // Count completed payments (rentals) for this user
    const rentalCount = await prisma.payment.count({
      where: {
        userId: userIdInt, // Now using the integer version
        paymentStatus: "completed"
      }
    });

    // If the user has 5 or more rentals, they should have discount status
    const shouldHaveDiscount = rentalCount >= 5;

    // Get current user status
    const user = await prisma.user.findUnique({
      where: { id: userIdInt }, // Also convert here
      select: { isDiscount: true }
    });

    // Update user status if it doesn't match what it should be
    if (user && user.isDiscount !== shouldHaveDiscount) {
      await prisma.user.update({
        where: { id: userIdInt }, // And here
        data: { isDiscount: shouldHaveDiscount }
      });
      
      return shouldHaveDiscount;
    }
    
    return user ? user.isDiscount : false;
  } catch (error) {
    console.error("Error checking discount eligibility:", error);
    return false;
  }
};