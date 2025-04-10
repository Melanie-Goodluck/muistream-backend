import express from 'express';
import cookieParser from 'cookie-parser';


import authRoutes from "./routes/auth.route.js";
import movieRoutes from "./routes/movie.route.js";
import tvRoutes from "./routes/tv.route.js";
import searchRoutes from "./routes/search.route.js";
import adminRoutes from './routes/admin.route.js';
import paymentRoutes from './routes/payment.route.js'
import reviewsRoutes from "./routes/reviews.route.js"
import favouriteRoutes from "./routes/favourite.route.js"


import { ENV_VARS } from './config/envVars.js';
import { connectDB } from './config/db.js';
import { protectRoute } from './middleware/protectRoute.js';
import emailRoutes from './routes/email.route.js';


const app = express();

const PORT = ENV_VARS.PORT;

app.use(express.json()); //  will allow us  parse the req.body/incoming request with JSON payloads
app.use(cookieParser()); //  will allow us to parse the cookies

app.use("/api/auth",authRoutes)
app.use("/api/movie", protectRoute, movieRoutes)
app.use("/api/tv", protectRoute, tvRoutes)
app.use("/api/search", searchRoutes)
app.use('/api/admin', adminRoutes);
app.use('/api/payment', paymentRoutes)
app.use('/api/reviews', reviewsRoutes)
app.use('/api/favourites', favouriteRoutes )
app.use('/api/email', emailRoutes)

app.listen(PORT, () => {
    console.log("Server started at http://localhost:"+ PORT);
    connectDB();
});

