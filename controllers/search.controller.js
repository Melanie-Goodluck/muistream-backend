import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();



export const searchMedia = async (req, res) => {
    try {
        const { query } = req.query;

        if (!query) {
            return res.status(400).json({ success: false, message: "Search query is required" });
        }

        // Convert query to lowercase for case-insensitive search
        const searchQuery = query.toLowerCase();

        // Search for movies and TV shows based on title, overview, genres, and cast names
        const movies = await prisma.movie.findMany({
            where: {
                OR: [
                    { title: { contains: searchQuery, mode: "insensitive" } },
                    { overview: { contains: searchQuery, mode: "insensitive" } },
                    { genres: { hasSome: [searchQuery] } },
                    { cast: { some: { name: { contains: searchQuery, mode: "insensitive" } } } }
                ]
            },
            include: { cast: true },
            orderBy: { title: "asc" }
        });

        const tvShows = await prisma.tvShow.findMany({
            where: {
                OR: [
                    { title: { contains: searchQuery, mode: "insensitive" } },
                    { overview: { contains: searchQuery, mode: "insensitive" } },
                    { genres: { hasSome: [searchQuery] } },
                    { cast: { some: { name: { contains: searchQuery, mode: "insensitive" } } } }
                ]
            },
            include: { cast: true },
            orderBy: { title: "asc" }
        });

        res.status(200).json({ success: true, movies, tvShows });
    } catch (error) {
        console.error("Error in searchMedia:", error);
        res.status(500).json({ success: false, message: "Internal server error" });
    }
};


// Save search to history
export const saveSearchHistory = async (req, res) => {
    try {
        if (!req.user || !req.user.id) {
            return res.status(401).json({ success: false, message: "Unauthorized" });
        }

        const { searchTerm, results } = req.body;

        if (!searchTerm) {
            return res.status(400).json({ success: false, message: "Search term is required" });
        }

        // Get the user's current search history
        const user = await prisma.user.findUnique({
            where: { id: req.user.id },
            select: { searchHistory: true }
        });

        // Initialize search history if it doesn't exist
        const searchHistory = user?.searchHistory || [];

        // Create a new search history item
        const newItem = {
            id: Date.now(), // Use timestamp as ID
            searchTerm,
            results: results || [],
            timestamp: new Date().toISOString()
        };

        // Add to the beginning of the array (most recent first)
        const updatedHistory = [newItem, ...searchHistory];

        // Limit history to 20 items
        const limitedHistory = updatedHistory.slice(0, 20);

        // Update the user's search history
        await prisma.user.update({
            where: { id: req.user.id },
            data: { searchHistory: limitedHistory }
        });

        res.status(200).json({ success: true, message: "Search history saved" });
    } catch (error) {
        console.error("Error in saveSearchHistory:", error);
        res.status(500).json({ success: false, message: "Internal server error" });
    }
};

// Get search history
export const getSearchHistory = async (req, res) => {
    try {
        if (!req.user || !req.user.id) {
            return res.status(401).json({ success: false, message: "Unauthorized" });
        }

        const user = await prisma.user.findUnique({
            where: { id: req.user.id },
            select: { searchHistory: true }
        });

        const searchHistory = user?.searchHistory || [];

        res.status(200).json({ success: true, content: searchHistory });
    } catch (error) {
        console.error("Error in getSearchHistory:", error);
        res.status(500).json({ success: false, message: "Internal server error" });
    }
};

// Remove a specific search history item
export const removeSearchHistoryItem = async (req, res) => {
    try {
        if (!req.user || !req.user.id) {
            return res.status(401).json({ success: false, message: "Unauthorized" });
        }

        const { id } = req.params;
        
        // Parse the ID to number since we're using timestamp as ID
        const itemId = parseInt(id);

        // Get the user's current search history
        const user = await prisma.user.findUnique({
            where: { id: req.user.id },
            select: { searchHistory: true }
        });

        const searchHistory = user?.searchHistory || [];

        // Remove the specified item
        const updatedHistory = searchHistory.filter(item => item.id !== itemId);

        // Update the user's search history
        await prisma.user.update({
            where: { id: req.user.id },
            data: { searchHistory: updatedHistory }
        });

        res.status(200).json({ success: true, message: "Item removed from search history" });
    } catch (error) {
        console.error("Error in removeSearchHistoryItem:", error);
        res.status(500).json({ success: false, message: "Internal server error" });
    }
};

// Clear all search history
export const clearSearchHistory = async (req, res) => {
    try {
        if (!req.user || !req.user.id) {
            return res.status(401).json({ success: false, message: "Unauthorized" });
        }

        // Update the user's search history to an empty array
        await prisma.user.update({
            where: { id: req.user.id },
            data: { searchHistory: [] }
        });

        res.status(200).json({ success: true, message: "Search history cleared" });
    } catch (error) {
        console.error("Error in clearSearchHistory:", error);
        res.status(500).json({ success: false, message: "Internal server error" });
    }
};