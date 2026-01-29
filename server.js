const express = require("express");
const mongoose = require("mongoose");
const dotenv = require("dotenv");
const { body, param, validationResult } = require("express-validator");

dotenv.config(); // Load environment variables

const app = express();
const PORT = 3000;
const SECRET_KEY = process.env.SECRET_KEY;
const MONGO_URI = process.env.MONGO_URI;

app.use(express.json());

// Connect to MongoDB
mongoose
  .connect(MONGO_URI)
  .then(() => console.log("Connected to MongoDB Atlas"))
  .catch(err => console.error("MongoDB Atlas connection error:", err));


  const listingSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  price: { type: String, required: true },
  address: { type: String, required: true },
  realtor: { type: String, required: true },
  bedrooms: { type: Number, required: true },
  bathrooms: { type: Number, required: true },
  sqft: { type: String, required: true },
  yearBuilt: { type: Number, required: true },
});

const Listing = mongoose.model("Listing", listingSchema);

const authenticate = (req, res, next) => {
  const apiKey = req.header("x-api-key");
  if (!apiKey || apiKey !== SECRET_KEY) {
    return res.status(401).json({ message: "Unauthorized: Invalid or missing API key" });
  }
  next();
};

// Get all listings
app.get("/listings", authenticate, async (req, res) => {
    try {
        const listings = await Listing.find();
        res.json(listings);
    } catch (err) {
        res.status(400).json({ message: "Error retrieving listings", error: err.message });
    }
});

// Create Listing (POST /listings)
app.post(
  "/listings",
  authenticate,
  [
    body("id").isString().withMessage("ID must be a string"),
    body("price").isString().withMessage("Price must be a string"),
    body("address").isString().notEmpty().withMessage("Address is required"),
    body("realtor").isString().notEmpty().withMessage("Realtor is required"),
    body("bedrooms").isInt({ min: 0 }).withMessage("Bedrooms must be a non-negative integer"),
    body("bathrooms").isInt({ min: 0 }).withMessage("Bathrooms must be a non-negative integer"),
    body("sqft").isString().withMessage("Sqft must be a string"),
    body("yearBuilt").isInt({ min: 1800 }).withMessage("Year built must be a valid year"),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      const listing = new Listing({
        id: req.body.id,
        price: req.body.price,
        address: req.body.address,
        realtor: req.body.realtor,
        bedrooms: req.body.bedrooms,
        bathrooms: req.body.bathrooms,
        sqft: req.body.sqft,
        yearBuilt: req.body.yearBuilt,
      });

      await listing.save();
      res.status(201).json({ message: "Listing created", listing });
    } catch (err) {
      res.status(400).json({ message: "Error creating listing", error: err.message });
    }
  }
);

// Update a Listing (PUT /listings/:id)
app.put(
  "/listings/:id",
  authenticate,
  [
    param("id").notEmpty().withMessage("ID is required"),
    body("price").optional().isString().withMessage("Price must be a string"),
    body("address").optional().isString().notEmpty().withMessage("Address cannot be empty"),
    body("realtor").optional().isString().notEmpty().withMessage("Realtor cannot be empty"),
    body("bedrooms").optional().isInt({ min: 0 }).withMessage("Bedrooms must be a non-negative integer"),
    body("bathrooms").optional().isInt({ min: 0 }).withMessage("Bathrooms must be a non-negative integer"),
    body("sqft").optional().isString().withMessage("Sqft must be a string"),
    body("yearBuilt").optional().isInt({ min: 1800 }).withMessage("Year built must be a valid year"),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      const idParam = String(req.params.id).trim();

      // Only update fields that are provided
      const updateFields = {};
      ["price", "address", "realtor", "bedrooms", "bathrooms", "sqft", "yearBuilt"].forEach(field => {
        if (req.body[field] !== undefined) updateFields[field] = req.body[field];
      });

      if (Object.keys(updateFields).length === 0) {
        return res.status(400).json({ message: "No fields provided to update" });
      }

      const updatedListing = await Listing.findOneAndUpdate(
        { id: idParam },
        { $set: updateFields },
        { new: true, runValidators: true }
      );

      if (!updatedListing) {
        return res.status(404).json({ message: "Listing not found" });
      }

      res.json({ message: "Listing updated", listing: updatedListing });
    } catch (err) {
      res.status(400).json({ message: "Error updating listing", error: err.message });
    }
  }
);

// Delete a Listing (DELETE /listings/:id)
app.delete(
  "/listings/:id",
  authenticate,
  [
    param("id").notEmpty().withMessage("ID is required"),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      const idParam = String(req.params.id).trim();

      const result = await Listing.deleteOne({ id: idParam });

      if (result.deletedCount === 0) {
        return res.status(404).json({ message: "Listing not found" });
      }

      res.json({ message: "Listing deleted" });
    } catch (err) {
      res.status(400).json({ message: "Error deleting listing", error: err.message });
    }
  }
);

// Start Server
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});


