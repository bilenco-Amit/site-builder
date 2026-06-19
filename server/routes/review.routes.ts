import express from "express";
import prisma from "../lib/prisma";

const router = express.Router();


// GET ALL REVIEWS

router.get("/", async (req, res) => {

  try {

    const reviews = await prisma.review.findMany({

      orderBy: {
        createdAt: "desc",
      },

    });

    res.json(reviews);

  } catch (error) {

    console.log(error);

    res.status(500).json({
      message: "Failed to fetch reviews",
    });

  }

});


// ADD REVIEW

router.post("/", async (req, res) => {

  try {

    const { name, message, rating } = req.body;

    const review = await prisma.review.create({

      data: {
        name,
        message,
        rating,
      },

    });

    res.json(review);

  } catch (error) {

    console.log(error);

    res.status(500).json({
      message: "Failed to add review",
    });

  }

});

export default router;