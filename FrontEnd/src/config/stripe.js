import { loadStripe } from '@stripe/stripe-js';

// This is your Stripe publishable key
const stripePromise = loadStripe('pk_test_51RqYhSJEkUWsUtyR6c97LcFEgL9Uw6OPkeQWfzI5i1lsnpZqfoOPjG8aTt8CernNeE4HGAMRfQJDYmEYiYif8KCH00xpmOtAkj');

export default stripePromise;
