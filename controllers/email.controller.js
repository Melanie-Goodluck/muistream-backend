import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const verifyEmail = async (req, res) => {
    const { token } = req.params;

    try {
        // Find the user with the given verification token using Prisma
        const user = await prisma.user.findFirst({
            where: { verificationToken: token }
        });

        if (!user) {
            return res.status(400).json({ success: false, message: 'Invalid verification token.' });
        }

        // Update the user record to mark as verified
        await prisma.user.update({
            where: { id: user.id },
            data: {
                isVerified: true,
                verificationToken: null
            }
        });

        // Redirect to frontend login page
        res.redirect(`${process.env.FRONTEND_URL}/login`);
    } catch (error) {
        console.error("Error verifying email:", error.message);
        res.status(500).json({ success: false, message: "Internal server error" });
    }
};

export { verifyEmail };