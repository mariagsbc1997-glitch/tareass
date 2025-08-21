 import express from "express";
import cors from "cors";
import Stripe from "stripe";
import dotenv from "dotenv";

dotenv.config(); 

const app = express();
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

app.use(cors());
app.use(express.json());


app.get("/", (req, res) => {
  res.send("Servidor backend funcionando 🚀");
});


app.post("/create-checkout-session", async (req, res) => {
  try {
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      mode: "payment",
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: "Zapatillas de prueba"
            },
            unit_amount: 20.000 
          },
          quantity: 1
        }
      ],
      success_url: "http://localhost:5500/sucess.html",
      cancel_url: "http://localhost:5500/cancel.html"
    });
    res.json({ url: session.url });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

const DEFAULT_PORT = 4242;

import net from "net";

function findFreePort(startPort) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.once("error", () => {
      
      resolve(findFreePort(startPort + 1));
    });
    server.once("listening", () => {
      server.close();
      resolve(startPort);
    });
    server.listen(startPort);
  });
}

(async () => {
  const port = await findFreePort(DEFAULT_PORT);
  app.listen(port, () => {
    console.log(`✅ Servidor corriendo en http://localhost:${port}`);
  });
})();
