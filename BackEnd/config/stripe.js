const stripe = require('stripe');
require('dotenv').config();

// Initialize Stripe with secret key
const stripeInstance = stripe(process.env.STRIPE_SECRET_KEY);

module.exports = stripeInstance;