import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';
import { ENV_VARS } from '../config/envVars.js';

const prisma = new PrismaClient();

export const protectRoute = async (req, res, next) => {
    try {
        const token = req.cookies["jwt-movie"];

        if (!token) {
            return res.status(401).json({ success: false, message: "Unauthorized - No Token Provided" });
        }

        const decoded = jwt.verify(token, ENV_VARS.JWT_SECRET);

        if (!decoded) {
            return res.status(401).json({ success: false, message: "Unauthorized - Invalid Token" });
        }

        const user = await prisma.user.findUnique({
            where: { id: decoded.userId },
            select: { id: true, email: true, username: true, image: true, searchHistory: true, isAdmin: true, isVip: true } // Add any other fields you need, excluding sensitive data like password
        });

        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        req.user = user;

        next();
    } catch (error) {
        console.error("Error in protectRoute middleware: ", error.message);
        res.status(500).json({ success: false, message: "Internal Server Error" });
    }
};
