/** "₹1,499" — Indian rupees, grouped in the Indian numbering system. */
export const formatPrice = (n: number) => `₹${n.toLocaleString("en-IN")}`;
