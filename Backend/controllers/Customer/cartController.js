const CartItem = require("../../models/Customer/Cart");

// Hardcoded userId for testing (remove this once user authentication is set up)
const TEST_USER_ID = "68d75d33566c5aa39dbd99b4";  // Replace with any valid user ID from your database

// Add an item to the cart
const addToCart = async (req, res) => {
  try {
    const { productId, quantity } = req.body;
    //const userId = req.user.id; // Assuming user is authenticated

    // Using the hardcoded userId for testing
    const userId = TEST_USER_ID;

    // Check if the user already has this product in their cart
    const existingCartItem = await CartItem.findOne({ userId, productId });

    if (existingCartItem) {
      // If the item is already in the cart, update the quantity
      existingCartItem.quantity += quantity;
      await existingCartItem.save();
      return res.status(200).json({ success: true, data: existingCartItem });
    }

    // If no cart item exists, create a new cart item
    const newCartItem = new CartItem({
      productId,
      quantity,
      userId,
    });

    await newCartItem.save();
    res.status(201).json({ success: true, data: newCartItem });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};

// Update the quantity of an item in the cart
const updateCartItem = async (req, res) => {
  try {
    const { itemId } = req.params;  // Cart item ID
    const { quantity } = req.body;

    const cartItem = await CartItem.findById(itemId);
    if (!cartItem) {
      return res.status(404).json({ success: false, message: "Cart item not found" });
    }

    // Update the quantity
    cartItem.quantity = quantity;
    await cartItem.save();

    res.status(200).json({ success: true, data: cartItem });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};

// Remove an item from the cart
const removeFromCart = async (req, res) => {
  try {
    const { itemId } = req.params;  // Cart item ID

    const cartItem = await CartItem.findByIdAndDelete(itemId);
    if (!cartItem) {
      return res.status(404).json({ success: false, message: "Cart item not found" });
    }

    res.status(200).json({ success: true, message: "Item removed from cart" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};

// Get all items in the user's cart
const getCartItems = async (req, res) => {
  try {
    const userId = TEST_USER_ID; // Use the logged-in user's ID (remove hardcoded ID once authentication is done)

    const cartItems = await CartItem.find({ userId }).populate("productId");  // You can populate to get product details
    if (cartItems.length === 0) {
      return res.status(404).json({ success: false, message: "Cart is empty" });
    }

    res.status(200).json({ success: true, data: cartItems });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};

module.exports = { addToCart, updateCartItem, removeFromCart, getCartItems };
