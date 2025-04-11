import { PrismaClient } from '@prisma/client';
import axios from 'axios';
import { checkDiscountEligibility } from '../middleware/checkRentalValidity.js';

const prisma = new PrismaClient();

// export const initiateFlutterwavePayment = async (req, res) => {
//     try {
//         const { userId, mediaType, mediaId, email, phone } = req.body;
//         const { origin } = req.headers;

//         // Validate input
//         if (!userId || !mediaType || !mediaId || !email) {
//             return res.status(400).json({ 
//                 success: false, 
//                 message: 'Missing required fields' 
//             });
//         }

//         // Get user and media details in parallel
//         const [user, mediaItem] = await Promise.all([
//             prisma.user.findUnique({
//                 where: { id: userId }
//             }),
//             mediaType.toLowerCase() === 'movie' 
//                 ? prisma.movie.findUnique({ where: { id: mediaId } })
//                 : prisma.tvShow.findUnique({ where: { id: mediaId } })
//         ]);

//         if (!user || !mediaItem) {
//             return res.status(404).json({ 
//                 success: false, 
//                 message: !user ? 'User not found' : 'Media not found' 
//             });
//         }

//         const amount = parseFloat(mediaItem.rentPrice.toString());

//         // Create payment record with the correct ID field
//         const paymentData = {
//             userId,
//             amount,
//             mediaType: mediaType.toLowerCase(),
//             paymentMethod: "Flutterwave",
//             paymentStatus: "pending"
//         };

//         // Add the correct media ID field based on type
//         if (mediaType.toLowerCase() === 'movie') {
//             paymentData.movieId = mediaId;
//         } else {
//             paymentData.tvShowId = mediaId;
//         }

//         const newPayment = await prisma.payment.create({
//             data: paymentData,
//             include: {
//                 user: true,
//                 movie: mediaType.toLowerCase() === 'movie',
//                 tvShow: mediaType.toLowerCase() === 'tvshow'
//             }
//         });

        
//         const payload = {
//             tx_ref: `FLW-${newPayment.id}-${Date.now()}`,
//             amount,
//             currency: 'NGN',
//             redirect_url: `${origin}/verify-payment`,
//             cancel_url: `${origin}/verify-payment`,
//             customer: {
//                 email: user.email,
//                 name: user.username,
//                 phonenumber: phone || '00000000000',
//             },
//             customizations: {
//                 title: `Rental: ${mediaItem.title}`,
//                 description: `Rental payment for ${mediaType}: ${mediaItem.title}`,
//                 logo: process.env.COMPANY_LOGO_URL
//             },
//             meta: {
//                 paymentId: newPayment.id,
//                 userId,
//                 mediaType,
//                 mediaId
//             }
//         };

//         const { data: flutterwaveResponse } = await axios.post(
//             'https://api.flutterwave.com/v3/payments',
//             payload,
//             {
//                 headers: {
//                     Authorization: `Bearer ${process.env.FLW_SECRET_KEY}`,
//                     'Content-Type': 'application/json',
//                 },
//             }
//         );

//         return res.json({ 
//             success: true, 
//             data: { 
//                 link: flutterwaveResponse.data.link,
//                 paymentId: newPayment.id,
//                 reference: payload.tx_ref
//             } 
//         });
        
//     } catch (error) {
//         console.error('Payment initiation error:', error);
//         return res.status(500).json({ 
//             success: false, 
//             message: 'Failed to initiate payment',
//             error: process.env.NODE_ENV === 'development' ? error.message : undefined
//         });
//     }
// };


export const initiateFlutterwavePayment = async (req, res) => {
    try {
        const { userId, mediaType, mediaId, email, phone } = req.body;
        const { origin } = req.headers;

        // Validate input
        if (!userId || !mediaType || !mediaId || !email) {
            return res.status(400).json({ 
                success: false, 
                message: 'Missing required fields' 
            });
        }

        // Get user and media details in parallel
        const [user, mediaItem] = await Promise.all([
            prisma.user.findUnique({
                where: { id: userId }
            }),
            mediaType.toLowerCase() === 'movie' 
                ? prisma.movie.findUnique({ where: { id: mediaId } })
                : prisma.tvShow.findUnique({ where: { id: mediaId } })
        ]);

        if (!user || !mediaItem) {
            return res.status(404).json({ 
                success: false, 
                message: !user ? 'User not found' : 'Media not found' 
            });
        }

        // Check and update discount eligibility
        const isDiscountUser = await checkDiscountEligibility(userId);

        // Calculate price with discount if applicable
        let amount = parseFloat(mediaItem.rentPrice.toString());
        let discountApplied = false;
        
        if (isDiscountUser) {
            amount = amount * 0.9; // Apply 10% discount
            discountApplied = true;
        }

        // Create payment record with the correct ID field
        const paymentData = {
            userId,
            amount,
            mediaType: mediaType.toLowerCase(),
            paymentMethod: "Flutterwave",
            paymentStatus: "pending",
            discountApplied // Track if discount was applied
        };

        // Add the correct media ID field based on type
        if (mediaType.toLowerCase() === 'movie') {
            paymentData.movieId = mediaId;
        } else {
            paymentData.tvShowId = mediaId;
        }

        const newPayment = await prisma.payment.create({
            data: paymentData,
            include: {
                user: true,
                movie: mediaType.toLowerCase() === 'movie',
                tvShow: mediaType.toLowerCase() === 'tvshow'
            }
        });

        const payload = {
            tx_ref: `FLW-${newPayment.id}-${Date.now()}`,
            amount,
            currency: 'NGN',
            redirect_url: `${origin}/api/verify-payment`,
            cancel_url: `${origin}/api/verify-payment`,
            customer: {
                email: user.email,
                name: user.username,
                phonenumber: phone || '00000000000',
            },
            customizations: {
                title: `Rental: ${mediaItem.title}`,
                description: `Rental payment for ${mediaType}: ${mediaItem.title}`,
                logo: process.env.COMPANY_LOGO_URL
            },
            meta: {
                paymentId: newPayment.id,
                userId,
                mediaType,
                mediaId,
                discountApplied
            }
        };

        const { data: flutterwaveResponse } = await axios.post(
            'https://api.flutterwave.com/v3/payments',
            payload,
            {
                headers: {
                    Authorization: `Bearer ${process.env.FLW_SECRET_KEY}`,
                    'Content-Type': 'application/json',
                },
            }
        );

        return res.json({ 
            success: true, 
            data: { 
                link: flutterwaveResponse.data.link,
                paymentId: newPayment.id,
                reference: payload.tx_ref,
                discountApplied
            } 
        });
        
    } catch (error) {
        console.error('Payment initiation error:', error);
        return res.status(500).json({ 
            success: false, 
            message: 'Failed to initiate payment',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};



export const verifyFlutterwavePayment = async (req, res) => {
    const { transaction_id, tx_ref, status } = req.query;

    try {
        if (!tx_ref) {
            return res.status(400).json({ 
                success: false, 
                message: "Missing payment reference" 
            });
        }

        const paymentId = tx_ref.split('-')[1];

        // Verify the payment exists
        const payment = await prisma.payment.findUnique({
            where: { id: parseInt(paymentId) },
            include: {
                user: true,
                movie: true,
                tvShow: true
            }
        });

        if (!payment) {
            return res.status(404).json({ 
                success: false, 
                message: "Payment not found" 
            });
        }

        // Verify payment with Flutterwave if status is successful
        if (status === 'successful' && transaction_id) {
            const { data: verification } = await axios.get(
                `https://api.flutterwave.com/v3/transactions/${transaction_id}/verify`,
                {
                    headers: {
                        Authorization: `Bearer ${process.env.FLW_SECRET_KEY}`
                    }
                }
            );

            if (verification.data.status === "successful" && 
                verification.data.amount >= payment.amount) {
                
                // Calculate rental start and end dates
                const rentalStartDate = new Date();
                const rentalEndDate = new Date(rentalStartDate);
                rentalEndDate.setDate(rentalStartDate.getDate() + 7); // 1 week rental

                // Update payment status to completed with rental dates
                const updatedPayment = await prisma.payment.update({
                    where: { id: parseInt(paymentId) },
                    data: { 
                        paymentStatus: "completed",
                        transactionId: transaction_id,
                        rentalStartDate: rentalStartDate,
                        rentalEndDate: rentalEndDate
                    }
                });

                await checkDiscountEligibility(payment.userId);

                return res.json({ 
                    success: true,
                    message: "Payment verified successfully",
                    payment: updatedPayment
                });
            }
        }

        // Previous error handling remains the same
        await prisma.payment.update({
            where: { id: parseInt(paymentId) },
            data: { 
                paymentStatus: "failed",
                transactionId: transaction_id || null
            }
        });

        return res.json({ 
            success: false,
            message: "Payment verification failed" 
        });

    } catch (error) {
        console.error('Payment verification error:', error);
        return res.status(500).json({ 
            success: false, 
            message: 'Failed to verify payment',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};



export const getUserRentals = async (req, res) => {
    try {
        const userId = req.user.id;

        const rentals = await prisma.payment.findMany({
            where: {
                userId: userId,
                paymentStatus: "completed"
            },
            include: {
                movie: true,
                tvShow: true
            },
            orderBy: { rentalEndDate: 'desc' }
        });

        // Transform rentals to include title and type
        const formattedRentals = rentals.map(rental => {
            // Check if either movie or tvShow exists before accessing title
            let title = "Unknown Title";
            if (rental.movie) {
                title = rental.movie.title;
            } else if (rental.tvShow) {
                title = rental.tvShow.title;
            }

            return {
                id: rental.id,
                title: title,
                mediaType: rental.mediaType,
                mediaId: rental.mediaType === "movie" ? rental.movieId : rental.tvShowId,
                rentalStartDate: rental.rentalStartDate,
                rentalEndDate: rental.rentalEndDate
            };
        });
        
        res.json({ 
            success: true, 
            rentals: formattedRentals 
        });
    } catch (error) {
        console.error('Error fetching user rentals:', error);
        res.status(500).json({ 
            success: false, 
            message: "Failed to fetch rentals" 
        });
    }
};


// export const getAllUsersRentals = async (req, res) => {
//     try {
//         const rentals = await prisma.payment.findMany({
//             where: {
//                 paymentStatus: "completed",
//                 rentalEndDate: { gt: new Date() } // Only active rentals
//             },
//             include: {
//                 user: true, // Include user details
//                 movie: true,
//                 tvShow: true
//             },
//             orderBy: [
//                 { rentalEndDate: 'desc' },
//                 { user: { username: 'asc' } }
//             ]
//         });

//         // Transform rentals to include more detailed information
//         const formattedRentals = rentals.map(rental => ({
//             id: rental.id,
//             username: rental.user.username,
//             email: rental.user.email,
//             title: rental.movie 
//                 ? rental.movie.title 
//                 : rental.tvShow.title,
//             mediaType: rental.mediaType,
//             rentalStartDate: rental.rentalStartDate,
//             rentalEndDate: rental.rentalEndDate,
//             amount: rental.amount
//         }));

//         res.json({ 
//             success: true, 
//             rentals: formattedRentals 
//         });
//     } catch (error) {
//         console.error('Error fetching all users rentals:', error);
//         res.status(500).json({ 
//             success: false, 
//             message: "Failed to fetch rentals" 
//         });
//     }
// };

export const getAllUsersRentals = async (req, res) => {
    try {
        const rentals = await prisma.payment.findMany({
            where: {
                paymentStatus: "completed",
                rentalEndDate: { gt: new Date() } // Only active rentals
            },
            include: {
                user: true, // Include user details
                movie: true,
                tvShow: true
            },
            orderBy: [
                { rentalEndDate: 'desc' },
                { user: { username: 'asc' } }
            ]
        });

        // Transform rentals to include more detailed information
        const formattedRentals = rentals.map(rental => ({
            id: rental.id,
            username: rental.user.username,
            email: rental.user.email,
            title: rental.movie 
                ? rental.movie.title 
                : rental.tvShow.title,
            mediaType: rental.mediaType,
            rentalStartDate: rental.rentalStartDate,
            rentalEndDate: rental.rentalEndDate,
            amount: rental.amount,
            discountApplied: rental.discountApplied || false
        }));

        res.json({ 
            success: true, 
            rentals: formattedRentals 
        });
    } catch (error) {
        console.error('Error fetching all users rentals:', error);
        res.status(500).json({ 
            success: false, 
            message: "Failed to fetch rentals" 
        });
    }
};


export const getUserDiscountStatus = async (req, res) => {
    try {
        const userId = req.user.id;
        
        // Check and update discount eligibility
        const isDiscountUser = await checkDiscountEligibility(userId);
        
        // Get rental count
        const rentalCount = await prisma.payment.count({
            where: {
                userId: userId,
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
        console.error('Error fetching discount status:', error);
        res.status(500).json({ 
            success: false, 
            message: "Failed to fetch discount status" 
        });
    }
};