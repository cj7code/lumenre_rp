/**
 * ==========================================================
 * server.js
 * ----------------------------------------------------------
 * Main entry point of Lumenre Results Portal backend.
 *
 * Responsibilities:
 * - Load environment variables
 * - Connect to MongoDB
 * - Configure Express middleware
 * - Register API routes (results portal + quiz platform)
 * - Serve uploaded PDF files
 * - Handle application errors
 * - Start server
 * ==========================================================
 */


// ==========================================================
// Import Packages
// ==========================================================

const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const path = require("path");


// ==========================================================
// Load Environment Variables
//
// IMPORTANT:
// This MUST happen before importing application files
// that depend on environment variables.
//
// Cloudinary, MongoDB, JWT and other configuration files
// read process.env when they are imported.
// ==========================================================

dotenv.config();

// ==========================================================
// Import Application Files
// ==========================================================

const connectDB = require("./config/db");

const studentRoutes = require("./routes/studentRoutes");
const bulkStudentRoutes = require("./routes/bulkStudentRoutes");
const studentActivityRoutes = require("./routes/studentActivityRoutes");
const resultSlipRoutes = require("./routes/resultSlipRoutes");
const auditRoutes = require("./routes/auditRoutes");
const authRoutes = require("./routes/authRoutes");
const resultRoutes = require("./routes/resultRoutes");
const adminRoutes = require("./routes/adminRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const quizRoutes = require("./routes/quiz");
const noteRoutes = require("./routes/noteRoutes");


const notFound = require("./middleware/notFound");
const errorHandler = require("./middleware/errorHandler");


// ==========================================================
// Connect MongoDB
// ==========================================================

connectDB();


// ==========================================================
// Create Express Application
// ==========================================================

const app = express();


// ==========================================================
// Trust Proxy
//
// Required for deployment platforms like Render.
// ==========================================================

app.set(
  "trust proxy",
  1
);



// ==========================================================
// CORS Configuration
//
// Allows:
// - Local React development
// - Production frontend deployment
// - API testing tools
// ==========================================================


// Built-in origins (unchanged) + anything listed in the
// CLIENT_URL / ALLOWED_ORIGINS environment variables
// (comma separated), e.g. a new Vercel domain.
const allowedOrigins = [

  "http://localhost:5173",

  "https://lumenre-rp.vercel.app",

  ...(
    `${process.env.CLIENT_URL || ""},${process.env.ALLOWED_ORIGINS || ""}`
  )
    .split(",")
    .map((origin) => origin.trim().replace(/\/$/, ""))
    .filter(Boolean)

];



app.use(

  cors({

    origin:(origin,callback)=>{


      // Allow requests from tools like:
      // Postman / Thunder Client

      if(!origin){

        return callback(
          null,
          true
        );

      }



      if(
        allowedOrigins.includes(origin)
      ){

        return callback(
          null,
          true
        );

      }



      return callback(

        new Error(
          "Not allowed by CORS"
        )

      );


    },


    methods:[

      "GET",
      "POST",
      "PUT",
      "PATCH",
      "DELETE"

    ],


    allowedHeaders:[

      "Content-Type",
      "Authorization"

    ],


    credentials:true

  })

);




// ==========================================================
// Global Middleware
// ==========================================================

app.use(
  express.json({ limit: "2mb" })
);

// Express 5 leaves req.body undefined when a request has no body
app.use((req, res, next) => {
  if (req.body === undefined) req.body = {};
  next();
});


app.use(

  express.urlencoded({

    extended:true

  })

);



// ==========================================================
// Serve Uploaded Files
//
// Allows browser access to uploaded PDFs:
//
// Production example:
// https://lumenre-rp.onrender.com/uploads/results/file.pdf
//
// IMPORTANT:
// This must come before error handling.
// ==========================================================


app.use(

  "/uploads",

  express.static(

    path.join(
      __dirname,
      "uploads"
    )

  )

);



// ==========================================================
// API Routes
// ==========================================================


app.use(
  "/api/students",
  studentRoutes
);


app.use(
  "/api/bulk-students",
  bulkStudentRoutes
);


app.use(
  "/api/student-activity",
  studentActivityRoutes
);


app.use(
  "/api/result-slips",
  resultSlipRoutes
);


app.use(
  "/api/audit",
  auditRoutes
);


app.use(
  "/api/payments",
  paymentRoutes
);


app.use(
  "/api/auth",
  authRoutes
);


app.use(
  "/api/results",
  resultRoutes
);


app.use(
  "/api/admin",
  adminRoutes
);


// Quiz platform (courses, quizzes, attempts, analytics, ...)
app.use(
  "/api/quiz",
  quizRoutes
);


// Notes (admin writes / uploads, students read)
app.use(
  "/api/notes",
  noteRoutes
);


app.get(
  "/api/health",
  (req,res)=>res.json({ status:"ok" })
);



// ==========================================================
// Test Route
// ==========================================================


app.get(
  "/",
  (req,res)=>{


    res.status(200).json({

      success:true,

      message:
      "Welcome to Lumenre Results Portal API 🚀"

    });


  }

);



// ==========================================================
// Error Handling Middleware
//
// These MUST always remain LAST.
// ==========================================================


app.use(
  notFound
);


app.use(
  errorHandler
);



// ==========================================================
// Start Server
// ==========================================================


const PORT =
process.env.PORT || 5000;



app.listen(

  PORT,

  ()=>{


    console.log(

      `🚀 Server running on port ${PORT}`

    );


  }

);