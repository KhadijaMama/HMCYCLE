/**
 * Default pages (legal, about, FAQ, stores) and blog posts for HM Cycle,
 * Surat. Everything can be edited by the super admin in Website → Pages
 * and Website → Blog.
 *
 * IDs are fixed (not random) because the same seed runs on the server and
 * in the browser.
 */
import { photo } from "@/lib/images";
import { emptySeo } from "./content";
import type { BlogPost, CmsPage, ContentBlock, FaqItem, SeoMeta } from "./types";

type At = (daysAgo: number, hour?: number, minute?: number) => string;

/* ------------------------------------------------------------------ */
/* Small block helpers                                                 */
/* ------------------------------------------------------------------ */

type NoId<T> = T extends unknown ? Omit<T, "id"> : never;
type Draft = NoId<ContentBlock>;

const h2 = (text: string): Draft => ({ type: "heading", level: 2, text });
const h3 = (text: string): Draft => ({ type: "heading", level: 3, text });
const p = (text: string): Draft => ({ type: "paragraph", text });
const ul = (...items: string[]): Draft => ({ type: "list", ordered: false, items });
const ol = (...items: string[]): Draft => ({ type: "list", ordered: true, items });
const note = (text: string, tone: "info" | "success" | "warning" = "info"): Draft => ({ type: "callout", tone, text });
const table = (...rows: string[][]): Draft => ({ type: "table", rows });
const faq = (...items: FaqItem[]): Draft => ({ type: "faq", items });
const btn = (label: string, href: string): Draft => ({ type: "button", label, href });
const img = (src: string, alt: string, caption = ""): Draft => ({ type: "image", src, alt, caption });
const quote = (text: string, cite: string): Draft => ({ type: "quote", text, cite });
const hr = (): Draft => ({ type: "divider" });
const q = (question: string, answer: string): FaqItem => ({ q: question, a: answer });

function withIds(prefix: string, drafts: Draft[]): ContentBlock[] {
  return drafts.map((b, i) => ({ ...b, id: `${prefix}-b${i + 1}` }) as ContentBlock);
}

const CONTACT_BLOCK = (): Draft[] => [
  h2("Contact us"),
  p(
    "**HM Cycle**, Shree Complex, Adajan Gam Road, Adajan, Surat, Gujarat 395009. GSTIN 24ABCDE1234F1Z5.",
  ),
  ul(
    "Phone: +91 98765 00000 (10:00 am to 8:30 pm, all days)",
    "Email: support@hmcycle.com",
    "WhatsApp: +91 98765 00000",
    "Grievance Officer: Harsh Mehta, grievance@hmcycle.com",
  ),
];

type PageInput = {
  key: string;
  title: string;
  slug: string;
  excerpt: string;
  footerGroup: CmsPage["footerGroup"];
  sortOrder: number;
  blocks: Draft[];
  seo: Partial<SeoMeta>;
  updatedDaysAgo: number;
};

/* ------------------------------------------------------------------ */
/* Pages                                                               */
/* ------------------------------------------------------------------ */

export function createSeedPages(at: At): CmsPage[] {
  const lastUpdated = (days: number) => {
    const d = new Date(at(days));
    return `**Last updated:** ${d.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" })}`;
  };

  const pages: PageInput[] = [
    /* ---------------- Privacy ---------------- */
    {
      key: "privacy",
      title: "Privacy Policy",
      slug: "privacy-policy",
      excerpt: "How HM Cycle collects, uses and protects your personal data when you shop with us online or in our Surat stores.",
      footerGroup: "legal",
      sortOrder: 1,
      updatedDaysAgo: 30,
      blocks: [
        p(lastUpdated(30)),
        p(
          "This Privacy Policy explains how HM Cycle (\"HM Cycle\", \"we\", \"us\") collects, uses, shares and protects your personal data when you visit our website, place an order, contact us or visit our stores in Adajan and Vesu, Surat. We follow the Digital Personal Data Protection Act, 2023 and the Information Technology Act, 2000 and its rules.",
        ),
        h2("1. Data we collect"),
        ul(
          "**Account and contact details:** name, mobile number, email address and password (stored in protected form).",
          "**Delivery details:** shipping and billing addresses, pincode and delivery instructions.",
          "**Order details:** products bought, order history, returns, invoices and payment status.",
          "**Payment information:** we record whether a payment succeeded and the gateway reference number. Card, UPI and netbanking details are entered on the secure pages of our payment partners (Razorpay, Stripe and PayPal) and are **not stored by HM Cycle**.",
          "**Messages:** what you send us by WhatsApp, email, phone or the contact form.",
          "**Device and usage data:** browser type, pages visited and approximate location, collected through cookies and similar technology.",
        ),
        h2("2. How we use your data"),
        ul(
          "To process orders, arrange delivery, issue GST invoices and handle returns, refunds and warranty claims.",
          "To send order and delivery updates by WhatsApp, SMS or email.",
          "To answer questions and give after-sales service, such as booking a service at our workshop.",
          "To prevent fraud and keep our website secure.",
          "To send offers and new arrivals **only if you agree**. You can opt out at any time.",
          "To improve our website, products and stores using combined, anonymous statistics.",
        ),
        h2("3. Legal basis"),
        p(
          "We process your data with your consent, or where it is needed to fulfil your order and meet our legal duties, such as keeping tax records under GST law.",
        ),
        h2("4. Who we share data with"),
        p("We never sell your personal data. We share only what is needed with:"),
        ul(
          "Payment gateways (Razorpay, Stripe, PayPal) to complete payments.",
          "Courier and delivery partners, including our own HM Fleet in Surat, to deliver your order.",
          "Messaging providers, such as the WhatsApp Business Platform by Meta, to send order updates.",
          "IT, hosting and analytics providers that help us run the website, under confidentiality terms.",
          "Government authorities when required by law.",
        ),
        h2("5. WhatsApp and marketing messages"),
        p(
          "When you place an order we send order updates on WhatsApp to the number you give us. We send promotional messages only if you opt in. Reply **STOP** to any marketing message, or tell our team, to stop receiving them. Order updates may still be sent.",
        ),
        h2("6. Cookies"),
        p(
          "We use cookies and browser storage to keep your cart, wishlist and login, and to understand how the site is used. See our [Cookie Policy](/cookie-policy) for details.",
        ),
        h2("7. How long we keep data"),
        p(
          "We keep account data while your account is active. Order and invoice records are kept for as long as tax and accounting laws require, currently up to 8 years. After that, data is deleted or made anonymous.",
        ),
        h2("8. Your rights"),
        ul(
          "Ask for a summary of the personal data we hold about you.",
          "Ask us to correct or update your data.",
          "Ask us to delete your data, unless we must keep it by law.",
          "Withdraw consent for marketing at any time.",
          "Nominate another person to exercise your rights in case of death or incapacity.",
          "Raise a complaint with our Grievance Officer, and then with the Data Protection Board of India.",
        ),
        p("Most details can be changed in [My Account](/account). For other requests, email support@hmcycle.com."),
        h2("9. Security"),
        p(
          "We use HTTPS encryption, access controls and trusted service providers to protect your data. No system is completely secure, so please keep your password private and tell us at once if you suspect misuse.",
        ),
        h2("10. Children"),
        p(
          "Our website is meant for adults. Parents or guardians should place orders for children. We do not knowingly collect data from children without a parent's consent.",
        ),
        h2("11. Changes to this policy"),
        p("We may update this policy. The date at the top shows the latest version. Big changes will be shown on the website."),
        ...CONTACT_BLOCK(),
      ],
      seo: {
        title: "Privacy Policy | HM Cycle Surat",
        description: "How HM Cycle Surat collects, uses and protects your personal data, payment details and WhatsApp messages under the DPDP Act, 2023.",
        keywords: "HM Cycle privacy policy, data protection, DPDP Act",
        faqs: [
          q("Does HM Cycle store my card or UPI details?", "No. Card, UPI and netbanking details are entered on the secure pages of Razorpay, Stripe or PayPal. HM Cycle only stores whether the payment succeeded and its reference number."),
          q("How do I stop promotional WhatsApp messages?", "Reply STOP to any promotional message or tell our support team. Order and delivery updates may still be sent."),
          q("Can I ask HM Cycle to delete my data?", "Yes. Email support@hmcycle.com. We will delete your data except records we must keep by law, such as GST invoices."),
        ],
      },
    },

    /* ---------------- Terms ---------------- */
    {
      key: "terms",
      title: "Terms & Conditions",
      slug: "terms-and-conditions",
      excerpt: "The rules for using the HM Cycle website and buying from us online or in our Surat stores.",
      footerGroup: "legal",
      sortOrder: 2,
      updatedDaysAgo: 30,
      blocks: [
        p(lastUpdated(30)),
        p(
          "These Terms & Conditions apply when you use the HM Cycle website or buy from us. By placing an order you agree to them. Please read them together with our [Privacy Policy](/privacy-policy), [Shipping Policy](/shipping-policy), [Return & Refund Policy](/return-refund-policy) and [Cancellation Policy](/cancellation-policy).",
        ),
        h2("1. About us"),
        p(
          "The website is run by HM Cycle, a bicycle retailer with stores at Shree Complex, Adajan Gam Road, Adajan, Surat 395009 and Shop 8, VIP Road, Vesu, Surat 395007. GSTIN 24ABCDE1234F1Z5.",
        ),
        h2("2. Your account"),
        ul(
          "You must be 18 or older to buy, or buy under a parent or guardian's supervision.",
          "Give correct name, phone, email and address details.",
          "Keep your password private. You are responsible for orders placed from your account.",
          "We may suspend accounts used for fraud or misuse.",
        ),
        h2("3. Products and prices"),
        ul(
          "All prices are in Indian Rupees and include GST unless stated otherwise.",
          "Product photos are for illustration. Colours and small details may vary slightly.",
          "Specifications come from the manufacturer and may change without notice.",
          "We try to keep prices and stock correct. If a price is clearly wrong, we may cancel the order and refund you in full.",
          "Offers and coupon codes have their own conditions and cannot be combined unless stated.",
        ),
        h2("4. Orders"),
        p(
          "Your order is an offer to buy. A contract is formed when we confirm and dispatch it. We may refuse or cancel an order if the product is out of stock, the address is outside our delivery area, payment fails or we suspect fraud. Any money paid is refunded in full in such cases.",
        ),
        h2("5. Payment"),
        ul(
          "Online payments are handled by Razorpay (UPI, cards, netbanking, wallets, EMI), Stripe (cards) and PayPal (international, charged in USD).",
          "Cash on delivery is available on orders up to ₹50,000.",
          "EMI terms are set by your bank or card issuer.",
          "An order paid online is confirmed only after the gateway confirms the payment.",
        ),
        h2("6. Delivery, returns and warranty"),
        p(
          "Delivery times, returns, refunds and warranty are explained in our [Shipping Policy](/shipping-policy), [Return & Refund Policy](/return-refund-policy) and [Warranty & Service Policy](/warranty-policy).",
        ),
        h2("7. Safe use of bicycles"),
        p(
          "Bicycles and e-bikes must be ridden safely and in line with traffic rules. Always wear a helmet. Children should ride under adult supervision. HM Cycle is not responsible for injury or damage caused by unsafe riding, poor maintenance or changes made to the bike by others.",
        ),
        h2("8. Website use"),
        ul(
          "Do not misuse the website, try to break its security or copy its content for commercial use.",
          "Text, photos, logos and design on this site belong to HM Cycle or its partners.",
          "Links to other websites are for convenience. We are not responsible for their content.",
        ),
        h2("9. Limitation of liability"),
        p(
          "To the extent allowed by law, our liability for any order is limited to the amount you paid for it. We are not liable for indirect losses. Nothing here limits your rights under the Consumer Protection Act, 2019.",
        ),
        h2("10. Governing law"),
        p("These terms are governed by the laws of India. Courts at Surat, Gujarat have jurisdiction."),
        h2("11. Changes"),
        p("We may update these terms from time to time. The version on the website when you place an order applies to that order."),
        ...CONTACT_BLOCK(),
      ],
      seo: {
        title: "Terms & Conditions | HM Cycle Surat",
        description: "Terms for buying bicycles, e-bikes and accessories from HM Cycle online and at our Adajan and Vesu stores in Surat.",
        keywords: "HM Cycle terms and conditions, cycle shop Surat terms",
        faqs: [
          q("Are HM Cycle prices inclusive of GST?", "Yes. All prices on the website are in Indian Rupees and include GST unless stated otherwise."),
          q("Which courts have jurisdiction over HM Cycle orders?", "Courts at Surat, Gujarat have jurisdiction, and the laws of India apply."),
        ],
      },
    },

    /* ---------------- Returns ---------------- */
    {
      key: "returns",
      title: "Return & Refund Policy",
      slug: "return-refund-policy",
      excerpt: "Return unused products within 7 days. Refunds go back to your original payment method in 5–7 working days.",
      footerGroup: "legal",
      sortOrder: 3,
      updatedDaysAgo: 30,
      blocks: [
        p(lastUpdated(30)),
        p("We want you to love your ride. If something is not right, you can return it within **7 days of delivery**."),
        h2("1. What can be returned"),
        ul(
          "Unused products in their original packaging, with all tags, manuals, accessories and the invoice.",
          "Products delivered damaged, defective or different from what you ordered.",
          "Bicycles that have not been ridden outdoors and show no scratches or wear.",
        ),
        h2("2. What cannot be returned"),
        ul(
          "Products that have been used, ridden, washed or damaged after delivery.",
          "Helmets, gloves and other personal-care items once the seal or packaging is opened, for hygiene reasons.",
          "Bicycles changed or fitted with extra parts after delivery.",
          "Products bought on clearance sale marked \"non-returnable\".",
        ),
        note("Received a damaged or wrong product? Please tell us within **48 hours** of delivery with photos, so we can replace it quickly.", "warning"),
        h2("3. How to return"),
        ol(
          "Go to [My Account](/account), open the order and choose the item, or WhatsApp us on +91 98765 00000 with your order number.",
          "Our team confirms the return, usually within 24 hours.",
          "In Surat city we pick up the product free of charge. Outside Surat we arrange a courier pickup where available.",
          "You can also drop it at our Adajan or Vesu store.",
          "We inspect the product within 2 working days of receiving it.",
        ),
        h2("4. Refunds"),
        table(
          ["Payment method", "Refund to", "Time after approval"],
          ["UPI, cards, netbanking, wallets (Razorpay)", "Original payment method", "5–7 working days"],
          ["Cards via Stripe", "Original card", "5–10 working days"],
          ["PayPal", "PayPal account", "3–5 working days"],
          ["Cash on delivery", "Bank transfer or UPI", "5–7 working days"],
        ),
        p("Bank processing times may vary. Shipping charges are refunded only if the product was damaged, defective or wrong."),
        h2("5. Exchanges"),
        p(
          "Want a different size or colour? We can exchange it if stock is available. Visit our store for a size check, or ask us on WhatsApp. If the new product costs more, you pay the difference; if less, we refund it.",
        ),
        ...CONTACT_BLOCK(),
      ],
      seo: {
        title: "Return & Refund Policy | HM Cycle Surat",
        description: "7-day returns on unused bicycles and accessories. Free pickup in Surat. Refunds to your original payment method in 5–7 working days.",
        keywords: "HM Cycle return policy, cycle refund, return bicycle Surat",
        faqs: [
          q("How many days do I have to return a cycle to HM Cycle?", "You can return an unused cycle in its original packaging within 7 days of delivery."),
          q("How long does an HM Cycle refund take?", "Refunds go to your original payment method within 5–7 working days after we approve the return. COD orders are refunded by bank transfer or UPI."),
          q("Is return pickup free in Surat?", "Yes. We pick up returns free of charge within Surat city."),
        ],
      },
    },

    /* ---------------- Shipping ---------------- */
    {
      key: "shipping",
      title: "Shipping & Delivery Policy",
      slug: "shipping-policy",
      excerpt: "Free same or next day delivery in Surat. 2–4 days across Gujarat and 4–8 days for the rest of India.",
      footerGroup: "legal",
      sortOrder: 4,
      updatedDaysAgo: 30,
      blocks: [
        p(lastUpdated(30)),
        h2("1. Delivery times"),
        table(
          ["Where", "Usual delivery time", "Delivered by"],
          ["Surat city (pincodes 394xxx, 395xxx)", "Same day or next day", "HM Fleet, our own team"],
          ["Rest of Gujarat", "2–4 working days", "Courier partners"],
          ["Rest of India", "4–8 working days", "Courier partners"],
        ),
        p("Orders placed before 4 pm are usually dispatched the same day. Delivery dates are estimates and may change during festivals, heavy rain or other events outside our control."),
        h2("2. Delivery charges"),
        ul(
          "**Free delivery** on orders of ₹7,499 or more.",
          "₹199 for orders below ₹7,499.",
          "Delivery is always free within Surat city for bicycles.",
        ),
        h2("3. Ready to ride"),
        p(
          "In Surat, bicycles are delivered **fully assembled**. Our team sets the saddle and handlebar height for the rider and checks brakes and gears. Outside Surat, bicycles are shipped about 85% assembled with simple fitting instructions. Any local mechanic can finish the job, or call us for help.",
        ),
        h2("4. Tracking"),
        p(
          "We send your tracking number by WhatsApp, SMS or email once the order ships. You can also follow it on our [Track Order](/track-order) page or in [My Account](/account).",
        ),
        h2("5. At delivery"),
        ul(
          "Please check the box for damage before accepting. If it is damaged, note it on the delivery slip and send us photos within 48 hours.",
          "Someone must be available to receive the order. For cash on delivery, please keep the exact amount or pay by UPI to the delivery person.",
          "If we cannot deliver after two attempts, the order may be returned and cancelled.",
        ),
        h2("6. International orders"),
        p("We currently deliver only within India. Customers abroad can pay with PayPal for delivery to an Indian address."),
        ...CONTACT_BLOCK(),
      ],
      seo: {
        title: "Shipping & Delivery Policy | HM Cycle Surat",
        description: "Free same or next day cycle delivery in Surat, fully assembled. 2–4 days across Gujarat, 4–8 days across India. Free shipping above ₹7,499.",
        keywords: "cycle delivery Surat, bicycle home delivery Surat, HM Cycle shipping",
        faqs: [
          q("How fast does HM Cycle deliver in Surat?", "Orders in Surat city are usually delivered the same day or the next day by our own team."),
          q("Is delivery free?", "Delivery is free on orders of ₹7,499 or more. Smaller orders have a ₹199 delivery charge."),
          q("Will my cycle come assembled?", "In Surat, yes. Outside Surat, cycles are shipped about 85% assembled with simple instructions."),
        ],
      },
    },

    /* ---------------- Cancellation ---------------- */
    {
      key: "cancellation",
      title: "Cancellation Policy",
      slug: "cancellation-policy",
      excerpt: "Cancel any order for free before it ships, straight from My Account.",
      footerGroup: "legal",
      sortOrder: 5,
      updatedDaysAgo: 30,
      blocks: [
        p(lastUpdated(30)),
        h2("1. Cancelling your order"),
        p(
          "You can cancel an order **free of charge until it is shipped**. Open [My Account](/account), choose the order and tap **Cancel order**, or WhatsApp us on +91 98765 00000 with your order number.",
        ),
        h2("2. After the order has shipped"),
        p(
          "Once an order has shipped it cannot be cancelled online. You can refuse the delivery or return the product under our [Return & Refund Policy](/return-refund-policy).",
        ),
        h2("3. Refunds for cancelled orders"),
        ul(
          "Online payments are refunded to the original payment method within 5–7 working days.",
          "Cash on delivery orders cancelled before shipping need no refund.",
          "Partly paid or EMI orders are refunded as per your bank's rules.",
        ),
        h2("4. Cancellation by HM Cycle"),
        p(
          "We may cancel an order if the product is out of stock, the price was shown wrongly, the address cannot be served, payment was not received or we suspect fraud. We will inform you and refund any amount paid in full.",
        ),
        h2("5. Unpaid online orders"),
        p("If an online payment is not completed, the order stays as \"payment pending\". You can pay for it later from My Account, or our team will contact you and cancel it if payment is not completed."),
        ...CONTACT_BLOCK(),
      ],
      seo: {
        title: "Cancellation Policy | HM Cycle Surat",
        description: "Cancel your HM Cycle order free before it ships from My Account. Refunds for online payments within 5–7 working days.",
        keywords: "cancel cycle order, HM Cycle cancellation",
        faqs: [
          q("Can I cancel my HM Cycle order?", "Yes, free of charge until it ships. Open My Account, choose the order and tap Cancel order."),
          q("When will I get my money back after cancelling?", "Online payments are refunded to the original payment method within 5–7 working days."),
        ],
      },
    },

    /* ---------------- Warranty ---------------- */
    {
      key: "warranty",
      title: "Warranty & Service Policy",
      slug: "warranty-policy",
      excerpt: "Every bike comes with the brand's warranty and a free first service at our Surat workshop.",
      footerGroup: "legal",
      sortOrder: 6,
      updatedDaysAgo: 30,
      blocks: [
        p(lastUpdated(30)),
        h2("1. Brand warranty"),
        p(
          "All products sold by HM Cycle are genuine and carry the manufacturer's warranty. The warranty period for each bike is shown on its product page, usually **12 months**. Some brands give a longer warranty on frames.",
        ),
        table(
          ["Part", "Typical warranty", "Notes"],
          ["Frame", "12 months or more (as per brand)", "Against manufacturing defects"],
          ["Fork and suspension", "6–12 months", "As per brand"],
          ["Gears, brakes, other parts", "6 months", "Normal wear not covered"],
          ["E-bike battery and motor", "12–24 months", "As per brand, with proper charging"],
          ["Tyres, tubes, brake pads, chain", "Not covered", "These wear with use"],
        ),
        h2("2. What the warranty does not cover"),
        ul(
          "Normal wear and tear, such as tyres, brake pads, chains and cables.",
          "Damage from accidents, falls, misuse, overloading or racing.",
          "Rust caused by poor storage or not cleaning the bike after rain.",
          "Repairs or changes made by someone other than HM Cycle or an authorised dealer.",
          "Commercial use, such as rental or delivery work, unless the brand allows it.",
        ),
        h2("3. Free first service"),
        p(
          "Every bicycle bought from HM Cycle gets a **free first service within 30 days**. New cables stretch and bolts settle in the first few weeks, so this check keeps your bike safe and smooth. Bring it to our Adajan or Vesu store any day between 10 am and 8:30 pm.",
        ),
        h2("4. How to make a warranty claim"),
        ol(
          "Keep your invoice. You can download it from [My Account](/account).",
          "Bring the bike to our store, or WhatsApp us photos and a short description.",
          "We inspect it and, if needed, send the claim to the brand.",
          "Approved parts are repaired or replaced free. Labour charges may apply for parts not covered.",
        ),
        h2("5. Paid service and repairs"),
        p("Our workshop services all brands, not just bikes bought from us. See our [Service & Repair](/service) page to book."),
        ...CONTACT_BLOCK(),
      ],
      seo: {
        title: "Warranty & Service Policy | HM Cycle Surat",
        description: "Genuine brand warranty on every bicycle and e-bike, plus a free first service within 30 days at HM Cycle's Surat workshop.",
        keywords: "cycle warranty, free cycle service Surat, HM Cycle warranty",
        faqs: [
          q("Does HM Cycle give a free service?", "Yes. Every bicycle bought from HM Cycle gets a free first service within 30 days at our Adajan or Vesu store."),
          q("What warranty do bicycles have?", "Each bike carries the manufacturer's warranty, usually 12 months, shown on its product page. Wear parts like tyres and brake pads are not covered."),
        ],
      },
    },

    /* ---------------- Cookies ---------------- */
    {
      key: "cookies",
      title: "Cookie Policy",
      slug: "cookie-policy",
      excerpt: "How HM Cycle uses cookies and browser storage for your cart, login and site statistics.",
      footerGroup: "legal",
      sortOrder: 7,
      updatedDaysAgo: 30,
      blocks: [
        p(lastUpdated(30)),
        p(
          "Cookies are small files saved in your browser. We also use similar browser storage (localStorage). They help the website remember you and work properly.",
        ),
        h2("Cookies we use"),
        table(
          ["Type", "What it does", "Can you turn it off?"],
          ["Essential", "Keeps your cart, wishlist, login and checkout working", "No, the site needs them"],
          ["Preferences", "Remembers choices such as closed popups", "Yes"],
          ["Analytics", "Counts visits and popular pages so we can improve the site", "Yes"],
          ["Payment", "Set by Razorpay, Stripe or PayPal during payment to prevent fraud", "Needed to pay online"],
        ),
        h2("Managing cookies"),
        p(
          "You can delete or block cookies in your browser settings. If you block essential cookies, your cart and login will not work.",
        ),
        h2("Third parties"),
        p(
          "Payment gateways and embedded content, such as YouTube videos or Google Maps links, may set their own cookies under their own privacy policies.",
        ),
        p("Read more in our [Privacy Policy](/privacy-policy)."),
        ...CONTACT_BLOCK(),
      ],
      seo: {
        title: "Cookie Policy | HM Cycle Surat",
        description: "Which cookies the HM Cycle website uses for your cart, login, analytics and payments, and how to manage them.",
        keywords: "HM Cycle cookie policy",
        faqs: [
          q("Why does HM Cycle use cookies?", "To keep your cart, wishlist and login working, remember your choices and count visits so we can improve the site."),
          q("Can I shop without cookies?", "Essential cookies are needed for the cart and checkout. You can turn off analytics and preference cookies in your browser."),
        ],
      },
    },

    /* ---------------- Grievance ---------------- */
    {
      key: "grievance",
      title: "Grievance Redressal",
      slug: "grievance-redressal",
      excerpt: "How to raise a complaint with HM Cycle and our Grievance Officer.",
      footerGroup: "legal",
      sortOrder: 8,
      updatedDaysAgo: 30,
      blocks: [
        p(lastUpdated(30)),
        p(
          "We take every complaint seriously. Under the Consumer Protection (E-Commerce) Rules, 2020, we have appointed a Grievance Officer.",
        ),
        h2("Step 1: Contact customer support"),
        ul(
          "WhatsApp or call +91 98765 00000 (10:00 am to 8:30 pm, all days)",
          "Email support@hmcycle.com with your order number",
          "Visit our Adajan or Vesu store",
        ),
        p("Most issues are solved within 24–48 hours."),
        h2("Step 2: Grievance Officer"),
        p("If you are not satisfied, contact our Grievance Officer:"),
        table(
          ["Name", "Harsh Mehta"],
          ["Designation", "Grievance Officer, HM Cycle"],
          ["Email", "grievance@hmcycle.com"],
          ["Phone", "+91 98765 00000"],
          ["Address", "Shree Complex, Adajan Gam Road, Adajan, Surat, Gujarat 395009"],
          ["Hours", "Monday to Saturday, 10:00 am to 6:00 pm"],
        ),
        note("We acknowledge every complaint within **48 hours** and aim to resolve it within **one month** of receiving it.", "success"),
        h2("What to include"),
        ul("Your name and phone number", "Order number", "What went wrong, with photos if possible", "What you would like us to do"),
        h2("Step 3: Consumer helpline"),
        p(
          "If the issue is still not resolved, you can contact the National Consumer Helpline (1915) or file a complaint on the government's consumer portal.",
        ),
      ],
      seo: {
        title: "Grievance Redressal | HM Cycle Surat",
        description: "Raise a complaint with HM Cycle Surat. Our Grievance Officer acknowledges within 48 hours and resolves within one month.",
        keywords: "HM Cycle complaint, grievance officer",
        faqs: [
          q("Who is HM Cycle's Grievance Officer?", "Harsh Mehta, reachable at grievance@hmcycle.com or +91 98765 00000."),
          q("How quickly are complaints handled?", "We acknowledge complaints within 48 hours and aim to resolve them within one month."),
        ],
      },
    },

    /* ---------------- About ---------------- */
    {
      key: "about",
      title: "About HM Cycle",
      slug: "about-us",
      excerpt: "A family cycle store in Surat helping riders of every age find the right bike.",
      footerGroup: "company",
      sortOrder: 10,
      updatedDaysAgo: 20,
      blocks: [
        img(photo("twoCyclists", 1600), "Two cyclists riding together on a road", "Riding is better together"),
        p(
          "HM Cycle is a bicycle store in Surat with showrooms in **Adajan** and **Vesu**. We help families, students, office commuters and weekend riders find the right bike, set it up properly and keep it running well.",
        ),
        h2("What we sell"),
        ul(
          "Mountain bikes and gear cycles for city roads and weekend trails",
          "Road and hybrid bikes for fitness and daily commuting",
          "Kids cycles, balance bikes and tricycles, sized by age",
          "Electric bikes for easy, sweat-free rides through Surat traffic",
          "Helmets, locks, lights and other accessories",
        ),
        p(
          "We stock brands such as Hero, Hero Lectro, Hercules, Firefox, Avon and Trek, and every product comes with full brand warranty.",
        ),
        h2("Our stores"),
        p(
          "Our Adajan showroom has three floors: kids bikes and accessories on the ground floor, mountain and road bikes on the first floor, and e-bikes and premium bikes on the second floor. Our Vesu branch on VIP Road is a smaller store with popular models and quick service. See [our stores](/store-locations) for addresses and timings.",
        ),
        h2("Our workshop"),
        p(
          "Every bike we sell gets a free first service. Our workshop also repairs and services bikes of all brands, from a simple puncture to a full overhaul. [Book a service](/service).",
        ),
        h2("What we believe"),
        ul(
          "**Right size first.** A bike that fits is safer and more fun, so we help every rider choose the right frame size.",
          "**Honest advice.** We suggest what suits your use and budget, not the most expensive bike.",
          "**Ready to ride.** Bikes leave our store or reach your home fully set up and checked.",
          "**Here after the sale.** Service, spares and advice for as long as you ride.",
        ),
        quote("Our goal is simple: more people in Surat riding bikes that fit them well.", "The HM Cycle team"),
        btn("Book a free test ride", "/test-ride"),
      ],
      seo: {
        title: "About HM Cycle | Cycle Store in Adajan & Vesu, Surat",
        description: "HM Cycle is a family bicycle store in Surat with showrooms in Adajan and Vesu, selling kids cycles, gear cycles and e-bikes with expert service.",
        keywords: "about HM Cycle, cycle shop Adajan, cycle shop Vesu, bicycle store Surat",
        faqs: [
          q("Where are HM Cycle's stores?", "HM Cycle has a showroom in Adajan (Shree Complex, Adajan Gam Road) and a branch in Vesu (Shop 8, VIP Road), both in Surat."),
          q("Which brands does HM Cycle sell?", "Hero, Hero Lectro, Hercules, Firefox, Avon, Trek and more, all with full brand warranty."),
        ],
      },
    },

    /* ---------------- FAQ ---------------- */
    {
      key: "faq",
      title: "Frequently Asked Questions",
      slug: "faq",
      excerpt: "Answers about ordering, payment, delivery in Surat, returns, warranty, kids bike sizes and e-bikes.",
      footerGroup: "company",
      sortOrder: 11,
      updatedDaysAgo: 15,
      blocks: [
        p("Can't find your answer? WhatsApp us on +91 98765 00000 or visit our Adajan or Vesu store."),
        h2("Ordering"),
        faq(
          q("How do I place an order?", "Add products to your cart, tap Checkout, enter your delivery details and choose a payment method. You'll get a confirmation on WhatsApp and email."),
          q("Do I need an account to order?", "No, you can check out as a guest. With an account you can track orders, save addresses and cancel orders easily."),
          q("Can I order on the phone or WhatsApp?", "Yes. Send us the product name or link on WhatsApp and our team will help you place the order."),
          q("Can I pick up my order from the store?", "Yes. Tell us at checkout in the notes, or call us, and collect it from our Adajan or Vesu store."),
        ),
        h2("Payment"),
        faq(
          q("Which payment methods do you accept?", "UPI (GPay, PhonePe, Paytm), debit and credit cards, netbanking and wallets through Razorpay, cards through Stripe, PayPal for international cards, and cash on delivery."),
          q("Is cash on delivery available?", "Yes, on orders up to ₹50,000. You can pay the delivery person in cash or by UPI."),
          q("Do you offer EMI?", "Yes. EMI on credit cards and selected debit cards is available through Razorpay at checkout. No-cost EMI offers depend on your bank."),
          q("Is it safe to pay online?", "Yes. Payments are processed on the secure pages of Razorpay, Stripe and PayPal. We never see or store your card or UPI details."),
        ),
        h2("Delivery in Surat"),
        faq(
          q("How long does delivery take in Surat?", "Usually the same day or the next day within Surat city."),
          q("Is delivery free?", "Free on orders of ₹7,499 or more, and bicycles are always delivered free within Surat. Otherwise ₹199."),
          q("Do you deliver outside Surat?", "Yes. 2–4 working days across Gujarat and 4–8 working days across India."),
          q("Will the cycle be assembled?", "In Surat, yes, fully assembled and adjusted for the rider. Outside Surat, about 85% assembled."),
        ),
        h2("Returns & cancellation"),
        faq(
          q("Can I return a cycle?", "Yes, within 7 days of delivery if it is unused and in its original packaging. See our Return & Refund Policy."),
          q("How do I cancel my order?", "Open My Account, choose the order and tap Cancel order. You can cancel free until the order ships."),
          q("When will I get my refund?", "Within 5–7 working days after the return is approved, to your original payment method."),
        ),
        h2("Warranty & service"),
        faq(
          q("Do bikes come with warranty?", "Yes, every bike has the brand's warranty, usually 12 months. The exact period is shown on each product page."),
          q("Is the first service free?", "Yes, every bike bought from HM Cycle gets a free first service within 30 days."),
          q("Do you service bikes bought elsewhere?", "Yes, our workshop services and repairs bicycles of all brands."),
        ),
        h2("Kids bikes & sizing"),
        faq(
          q("Which cycle size is right for my child?", "As a guide: 12-inch wheels for ages 2–4, 14–16 inch for 4–7, 20 inch for 7–10 and 24 inch for 10–13. See our cycle size chart for details."),
          q("Should my child start with a balance bike or training wheels?", "Balance bikes help children learn balance faster, usually from age 2. Training wheels suit children who want pedals from the start. Our guide explains both."),
          q("Can my child try the bike before buying?", "Yes. Bring your child to our Adajan store, where the whole ground floor is for kids bikes."),
        ),
        h2("E-bikes"),
        faq(
          q("How far can an e-bike go on one charge?", "Most of our e-bikes go 25–60 km per charge, depending on the model, rider weight and how much you pedal."),
          q("Do I need a licence for an e-bike?", "Pedal-assist e-bikes with a motor up to 250W and a top speed of 25 km/h generally do not need a licence or registration in India."),
          q("How long does charging take?", "Usually 3–5 hours from a normal home socket."),
        ),
      ],
      seo: {
        title: "FAQs | HM Cycle Surat",
        description: "Answers about ordering, payment, COD, delivery in Surat, returns, warranty, kids cycle sizes and e-bikes at HM Cycle.",
        keywords: "cycle shop Surat FAQ, kids cycle size, e-bike licence India, cycle delivery Surat",
        faqs: [],
      },
    },

    /* ---------------- Stores ---------------- */
    {
      key: "stores",
      title: "Our Stores in Surat",
      slug: "store-locations",
      excerpt: "Visit HM Cycle in Adajan or Vesu for test rides, size fitting and service. Open 10:00 am to 8:30 pm, all days.",
      footerGroup: "company",
      sortOrder: 12,
      updatedDaysAgo: 15,
      blocks: [
        p("Test ride any bike, get it fitted for the rider and take it home the same day. Both stores are open **10:00 am to 8:30 pm, all days**."),
        h2("Adajan Showroom"),
        p("Shree Complex, Adajan Gam Road, Adajan, Surat, Gujarat 395009. Phone: **0261 400 1001**."),
        table(
          ["Floor", "What you'll find"],
          ["Ground Floor", "Kids bikes, balance bikes, tricycles, helmets and accessories"],
          ["First Floor", "Mountain bikes, gear cycles and road bikes"],
          ["Second Floor", "Electric bikes and premium bikes"],
        ),
        p("Our main workshop is also here, for servicing, repairs and free first service."),
        h3("How to reach"),
        p("On Adajan Gam Road, close to the main Adajan market area. Parking is available in front of the complex. Look for HM Cycle on Google Maps for directions."),
        hr(),
        h2("Vesu Branch"),
        p("Shop 8, VIP Road, Vesu, Surat, Gujarat 395007. Phone: **0261 400 1002**."),
        p("A smaller store with our most popular bikes, kids cycles and accessories, plus quick repairs and puncture fixes."),
        h3("How to reach"),
        p("On VIP Road in Vesu, easy to reach from Piplod, Althan and City Light. Search for HM Cycle Vesu on Google Maps."),
        note("Want a specific model? Call or WhatsApp us first on +91 98765 00000 and we'll keep it ready for your test ride."),
        btn("Book a test ride", "/test-ride"),
        btn("Contact us", "/contact"),
      ],
      seo: {
        title: "HM Cycle Stores in Adajan & Vesu, Surat",
        description: "Visit HM Cycle at Adajan Gam Road and VIP Road, Vesu, Surat. Test rides, size fitting and cycle service. Open 10 am to 8:30 pm, all days.",
        keywords: "cycle shop near me Surat, cycle shop Adajan, cycle shop Vesu, bicycle showroom Surat",
        faqs: [
          q("What are HM Cycle's store timings?", "Both the Adajan and Vesu stores are open 10:00 am to 8:30 pm, all days."),
          q("Can I test ride a cycle in Surat before buying?", "Yes. Visit our Adajan or Vesu store, or book a test ride online."),
          q("Which HM Cycle store has e-bikes?", "The Adajan showroom has e-bikes and premium bikes on its second floor."),
        ],
      },
    },
  ];

  return pages.map((pg) => ({
    id: `page-${pg.key}`,
    title: pg.title,
    slug: pg.slug,
    excerpt: pg.excerpt,
    footerGroup: pg.footerGroup,
    blocks: withIds(pg.key, pg.blocks),
    status: "PUBLISHED" as const,
    sortOrder: pg.sortOrder,
    seo: emptySeo(pg.seo),
    createdAt: at(120),
    updatedAt: at(pg.updatedDaysAgo),
  }));
}

/* ------------------------------------------------------------------ */
/* Blog posts                                                          */
/* ------------------------------------------------------------------ */

type PostInput = {
  key: string;
  title: string;
  slug: string;
  excerpt: string;
  cover: string;
  category: string;
  tags: string[];
  daysAgo: number;
  blocks: Draft[];
  seo: Partial<SeoMeta>;
};

export function createSeedBlogPosts(at: At): BlogPost[] {
  const posts: PostInput[] = [
    /* 1 ---------------- Size chart ---------------- */
    {
      key: "size-chart",
      title: "Cycle Size Chart by Age and Height",
      slug: "cycle-size-chart-by-age",
      excerpt: "Find the right wheel and frame size for kids, teens and adults with our simple size chart and fitting tips.",
      cover: photo("riderYellowBike", 1600),
      category: "Buying Guides",
      tags: ["size guide", "kids bikes", "buying guide"],
      daysAgo: 4,
      blocks: [
        p(
          "The most common mistake when buying a cycle is choosing the wrong size. A bike that is too big is hard to control and unsafe. One that is too small is uncomfortable and tiring. This guide helps you choose the right size for every rider in the family.",
        ),
        h2("Kids cycles: choose by wheel size"),
        p(
          "Kids bikes are measured by **wheel size** in inches. Age is a good starting point, but the child's height and inside leg length matter more, because children grow at different speeds.",
        ),
        table(
          ["Age", "Height", "Wheel size", "Good first choice"],
          ["2–4 years", "85–105 cm", "12 inch", "Balance bike or 12\" with training wheels"],
          ["4–6 years", "100–115 cm", "14 inch", "14\" with training wheels"],
          ["5–8 years", "110–125 cm", "16 inch", "16\" kids bike"],
          ["7–10 years", "120–140 cm", "20 inch", "20\" single speed or 6-speed"],
          ["10–13 years", "135–155 cm", "24 inch", "24\" gear cycle"],
          ["13+ years", "150 cm and above", "26 / 27.5 inch", "Adult frame, small size"],
        ),
        note("Between two sizes? For young children, choose the smaller size so they can put both feet down. For older kids who ride confidently, the bigger size lasts longer."),
        h2("Adult cycles: choose by frame size"),
        p(
          "Adult bikes are measured by **frame size**, in inches for mountain and hybrid bikes, or centimetres for road bikes. Use your height as a guide:",
        ),
        table(
          ["Rider height", "MTB / hybrid frame", "Road bike frame"],
          ["150–160 cm (4'11\"–5'3\")", "13–15 inch (XS–S)", "47–50 cm"],
          ["160–170 cm (5'3\"–5'7\")", "15–17 inch (S–M)", "50–53 cm"],
          ["170–180 cm (5'7\"–5'11\")", "17–19 inch (M–L)", "53–56 cm"],
          ["180–190 cm (5'11\"–6'3\")", "19–21 inch (L–XL)", "56–59 cm"],
          ["Above 190 cm", "21 inch and above (XL)", "59 cm and above"],
        ),
        h2("The stand-over test"),
        p(
          "Stand over the bike with both feet flat on the ground. For a mountain bike there should be about **5–8 cm** of space between you and the top tube. For a road or hybrid bike, about **2–5 cm**. For kids, both feet should touch the ground comfortably when seated, or at least the balls of both feet for confident riders.",
        ),
        h2("Getting the fit right"),
        ul(
          "**Saddle height:** with the pedal at the bottom, your knee should be slightly bent, not fully straight.",
          "**Reach:** you should hold the handlebar with relaxed, slightly bent arms.",
          "**Brakes:** small hands need brake levers set closer to the grip.",
          "**Helmet:** always buy a helmet that fits snugly, with the strap closed under the chin.",
        ),
        p(
          "When you buy from HM Cycle, our team sets the saddle and handlebar for the rider before delivery, free of charge. Browse our [kids bikes](/categories/kids-bikes) or [shop by age](/shop-by-age), or visit our Adajan store to try sizes in person.",
        ),
        faq(
          q("What size cycle is right for an 8 year old?", "Most 8 year olds ride a 20-inch wheel bike. If your child is shorter than about 120 cm, a 16-inch bike may be easier to handle."),
          q("What cycle size should a 5'6\" adult buy?", "A rider around 168 cm usually fits a 16–17 inch mountain or hybrid frame, or a 52–53 cm road bike frame."),
          q("Should I buy a bigger cycle so my child can grow into it?", "Not more than one size up. A bike that is too big is hard to control and can make children lose confidence."),
        ),
        btn("Book a free size check", "/test-ride"),
      ],
      seo: {
        title: "Cycle Size Chart by Age & Height | HM Cycle Surat",
        description: "Simple cycle size chart for kids and adults: wheel size by age, frame size by height, plus fitting tips from HM Cycle Surat.",
        keywords: "cycle size chart, cycle size by age, kids cycle size, frame size by height, cycle shop Surat",
        faqs: [
          q("Which cycle size is right for a 10 year old?", "Most 10 year olds ride a 20 or 24 inch wheel bike, depending on height. Above about 135 cm, choose 24 inch."),
          q("How do I measure cycle frame size?", "Frame size is measured along the seat tube. Choose by your height using a size chart, then check with the stand-over test."),
        ],
      },
    },

    /* 2 ---------------- Commuting ---------------- */
    {
      key: "commute",
      title: "Best Cycles for Daily Commuting in Surat",
      slug: "best-cycles-for-commuting-in-surat",
      excerpt: "Hybrid, gear cycle or e-bike? How to choose a comfortable, reliable bike for your daily ride across Surat.",
      cover: photo("cityRider", 1600),
      category: "Riding in Surat",
      tags: ["commuting", "hybrid bikes", "Surat"],
      daysAgo: 12,
      blocks: [
        p(
          "Surat is a great city for cycling to work, college or the market. It is mostly flat, distances are short and a cycle often beats traffic on busy roads. But the right bike makes a big difference to comfort and safety. Here is how to choose.",
        ),
        h2("What a good commuter bike needs"),
        ul(
          "**Comfort:** an upright riding position and a padded saddle for daily use.",
          "**Reliable brakes:** disc brakes stop well even in the monsoon.",
          "**The right tyres:** medium-width tyres (around 1.5–2 inch) handle potholes and speed breakers better than thin road tyres.",
          "**Mudguards and a stand:** keep you clean on wet roads and make parking easy.",
          "**Lights and a lock:** essential for evening rides and parking at the office or station.",
        ),
        h2("Option 1: Hybrid bike"),
        p(
          "A [hybrid bike](/categories/hybrid-bikes) mixes the light frame of a road bike with the comfort of a mountain bike. It is our top pick for most commuters in Surat. It rolls fast on smooth roads like Gaurav Path and Dumas Road, yet stays comfortable on rougher city streets.",
        ),
        h2("Option 2: Gear mountain bike"),
        p(
          "A [mountain bike](/categories/mountain-bikes) with front suspension and gears is tougher and more forgiving on broken roads. It is a little heavier, so it suits riders who want one bike for both commuting and weekend rides.",
        ),
        h2("Option 3: Electric bike"),
        p(
          "If your ride is longer than 8–10 km each way, or you don't want to arrive sweaty in Surat's heat, an [e-bike](/categories/electric-bikes) is worth it. Pedal-assist gives you a gentle push, so you arrive fresh. Charging costs only a few rupees per day.",
        ),
        table(
          ["Daily distance", "Best choice", "Why"],
          ["Up to 5 km", "Single-speed or hybrid", "Simple, light and low maintenance"],
          ["5–12 km", "Hybrid or gear cycle", "Gears and comfort for longer rides"],
          ["12 km and above", "E-bike", "Arrive fresh without sweating"],
        ),
        h2("Tips for commuting safely in Surat"),
        ul(
          "Wear a helmet every time, even for short rides.",
          "Use front and rear lights after sunset and in heavy rain.",
          "Ride on the left and watch out for vehicles turning across your path.",
          "Avoid the busiest roads at peak hours; inner roads are often calmer.",
          "Carry water in summer and a light rain jacket during the monsoon.",
          "Lock your bike to a fixed object, and lock the frame, not just the wheel.",
        ),
        note("Not sure what suits your route? Tell us your daily distance and road type on WhatsApp and we'll suggest two or three options.", "success"),
        faq(
          q("Which cycle is best for office commute in Surat?", "A hybrid bike is the best all-round choice. For rides over 12 km each way, an e-bike helps you arrive fresh."),
          q("Do I need gears for cycling in Surat?", "Surat is mostly flat, so gears are not essential, but 7–21 gears make longer rides, headwinds and bridges much easier."),
          q("Is an e-bike worth it for daily use?", "Yes, if your commute is long. It costs very little to charge and saves effort in Surat's heat."),
        ),
        btn("Book a test ride", "/test-ride"),
      ],
      seo: {
        title: "Best Cycles for Daily Commuting in Surat",
        description: "Hybrid, gear cycle or e-bike? Choose the best commuter bike for Surat roads, with safety tips from HM Cycle.",
        keywords: "best cycle for commuting, office cycle Surat, hybrid bike Surat, e-bike for office",
        faqs: [
          q("What is the best commuter cycle in Surat?", "For most riders a hybrid bike with disc brakes, mudguards and lights is the best choice for Surat roads."),
          q("Can I commute by cycle in Surat in summer?", "Yes. Ride early or late, carry water, and consider an e-bike for longer rides to avoid overheating."),
        ],
      },
    },

    /* 3 ---------------- E-bike vs regular ---------------- */
    {
      key: "ebike-vs-cycle",
      title: "E-Bike vs Regular Cycle: Which Is Right for You?",
      slug: "e-bike-vs-regular-cycle",
      excerpt: "Cost, range, fitness, maintenance and rules compared, so you can decide between an electric bike and a regular cycle.",
      cover: photo("eBikeRiding", 1600),
      category: "E-Bikes",
      tags: ["e-bikes", "buying guide", "comparison"],
      daysAgo: 22,
      blocks: [
        p(
          "Electric bikes are becoming common on Surat roads. But are they right for you, or is a regular cycle the better choice? Here is a simple, honest comparison.",
        ),
        h2("How an e-bike works"),
        p(
          "Most e-bikes we sell are **pedal-assist**. A small motor, usually 250W, helps when you pedal, up to about 25 km/h. You still pedal, but it feels easy, as if you always have the wind behind you. Many models also have a throttle for short bursts.",
        ),
        h2("Side by side"),
        table(
          ["", "Regular cycle", "E-bike"],
          ["Price", "₹4,000–₹50,000", "₹25,000–₹70,000"],
          ["Effort", "All from you", "Low, motor helps"],
          ["Range", "As far as your legs go", "Typically 25–60 km per charge"],
          ["Weight", "11–16 kg", "20–28 kg"],
          ["Running cost", "Almost zero", "A few rupees per charge"],
          ["Maintenance", "Simple", "Simple, plus battery care"],
          ["Fitness", "Best workout", "Still good exercise"],
        ),
        h2("Choose an e-bike if…"),
        ul(
          "Your daily ride is longer than about 10 km each way.",
          "You want to arrive at work without sweating in Surat's heat.",
          "You are getting back to cycling after many years, or have knee or joint concerns.",
          "You want to replace short scooter trips and save on fuel.",
        ),
        h2("Choose a regular cycle if…"),
        ul(
          "You ride mainly for fitness and want the best workout.",
          "Your rides are short, such as to school or the market.",
          "You want a lighter bike that is easy to carry upstairs.",
          "Your budget is under ₹20,000.",
        ),
        h2("Rules in India"),
        p(
          "Pedal-assist e-bikes with a motor up to 250W and a top speed up to 25 km/h are generally treated like bicycles: **no licence, registration or insurance is needed**. Faster or more powerful electric two-wheelers need registration. Always wear a helmet either way.",
        ),
        h2("Battery care tips"),
        ul(
          "Charge after every few rides; don't let the battery run to zero often.",
          "Use only the charger that came with the bike.",
          "Keep the battery away from heavy rain and direct afternoon sun when parked.",
          "If you don't ride for a few weeks, store the battery about half charged.",
        ),
        p("Want to feel the difference? Book a test ride on both types at our Adajan showroom, where the second floor is dedicated to e-bikes."),
        faq(
          q("Do I need a licence for an electric cycle in India?", "No, not for pedal-assist e-bikes with a motor up to 250W and a top speed of 25 km/h."),
          q("How long does an e-bike battery last?", "A good lithium battery usually lasts 500–800 full charges, which is often 3–5 years of regular use."),
          q("Can I ride an e-bike in the rain?", "Light rain is fine for most e-bikes. Avoid riding through deep water and don't wash the motor or battery with a pressure jet."),
        ),
        btn("Shop e-bikes", "/categories/electric-bikes"),
      ],
      seo: {
        title: "E-Bike vs Regular Cycle: Which to Buy? | HM Cycle",
        description: "Compare e-bikes and regular cycles on price, range, effort, maintenance and rules in India. Expert advice from HM Cycle Surat.",
        keywords: "e-bike vs cycle, electric cycle Surat, e-bike licence India, electric cycle price",
        faqs: [
          q("Is an e-bike better than a normal cycle?", "An e-bike is better for long commutes and hot weather. A normal cycle is lighter, cheaper and gives a stronger workout."),
          q("How much does it cost to charge an e-bike?", "A full charge usually uses less than one unit of electricity, which costs only a few rupees."),
        ],
      },
    },

    /* 4 ---------------- Monsoon care ---------------- */
    {
      key: "monsoon-care",
      title: "Monsoon Cycle Care: Protect Your Bike in Surat's Rains",
      slug: "monsoon-cycle-care",
      excerpt: "Simple cleaning, oiling and storage habits that stop rust and keep your bike safe through the monsoon.",
      cover: photo("mtbSplash", 1600),
      category: "Maintenance",
      tags: ["maintenance", "monsoon", "rust"],
      daysAgo: 35,
      blocks: [
        p(
          "Surat gets heavy rain from June to September, and wet roads, mud and humidity are hard on bicycles. Rust, squeaky chains and weak brakes are the most common problems we see in our workshop after the monsoon. A few simple habits prevent most of them.",
        ),
        h2("Before the monsoon"),
        ul(
          "**Get a service:** have brakes, cables and the chain checked. Our workshop does a quick pre-monsoon check.",
          "**Fit mudguards:** they keep water and mud off you and the drivetrain.",
          "**Check tyres:** worn tyres slip on wet roads. Replace them if the tread is smooth.",
          "**Lights:** visibility drops in heavy rain, so use bright front and rear lights.",
        ),
        h2("After every wet ride"),
        ol(
          "Wipe the frame, chain and wheel rims with a dry cloth.",
          "Rinse off mud with gentle water. Never use a pressure jet on bearings or e-bike motors.",
          "Dry the chain, then apply a few drops of chain lube on each link and wipe off the extra.",
          "Squeeze the brakes a few times to dry the pads.",
          "Park the bike indoors or under a cover, not in the open.",
        ),
        note("Use proper cycle chain lube, not cooking oil or engine oil. They attract dirt and make the chain wear faster.", "warning"),
        h2("Weekly checks"),
        ul(
          "Look for orange rust spots on the chain, bolts and cables.",
          "Check tyre pressure; tyres lose air faster in changing weather.",
          "Test both brakes before you ride. Wet rim brakes need more distance to stop.",
          "Listen for squeaks: they usually mean something needs oil or cleaning.",
        ),
        h2("Riding safely in the rain"),
        ul(
          "Brake earlier and more gently than usual.",
          "Avoid painted road markings and metal covers; they are slippery when wet.",
          "Don't ride through deep water, as it can hide potholes.",
          "Wear bright colours or a reflective jacket.",
        ),
        h2("E-bike owners"),
        p(
          "Most e-bikes handle light rain well, but keep the battery and charging port dry. Never charge a wet battery. Wipe the bike down before you plug it in.",
        ),
        p(
          "After the monsoon, bring your bike in for a full service. We clean and re-grease bearings, replace rusted cables and check brakes. [Book a service](/service) at our Adajan or Vesu store.",
        ),
        faq(
          q("How do I stop my cycle from rusting in the monsoon?", "Wipe it dry after every wet ride, oil the chain weekly with proper chain lube, and park it indoors or under a cover."),
          q("Which oil is best for a cycle chain?", "Use a wet-type cycle chain lube during the monsoon. Avoid cooking oil, engine oil and grease on the chain."),
          q("How often should I service my cycle in the rainy season?", "Get a check before the monsoon and a full service after it. Regular riders can add a quick mid-season check."),
        ),
        btn("Book a service", "/service"),
      ],
      seo: {
        title: "Monsoon Cycle Care Tips for Surat | HM Cycle",
        description: "Stop rust and keep brakes working in Surat's monsoon: cleaning, oiling, storage and safe riding tips from HM Cycle's workshop.",
        keywords: "cycle maintenance monsoon, cycle rust, cycle service Surat, chain lube",
        faqs: [
          q("Should I wash my cycle after riding in the rain?", "Wipe or gently rinse off mud, then dry it and oil the chain. Avoid pressure washers."),
          q("Where can I service my cycle in Surat?", "HM Cycle's workshops in Adajan and Vesu service and repair bicycles of all brands."),
        ],
      },
    },

    /* 5 ---------------- First bike ---------------- */
    {
      key: "first-bike",
      title: "Choosing Your Child's First Bike: Balance Bike or Training Wheels?",
      slug: "choosing-your-childs-first-bike",
      excerpt: "When to start, which type to choose and how to help your child ride safely and confidently.",
      cover: "/products/balance-bike.svg",
      category: "Buying Guides",
      tags: ["kids bikes", "balance bikes", "first bike"],
      daysAgo: 45,
      blocks: [
        p(
          "Learning to ride is a big moment for every child. Choosing the right first bike makes it easier, safer and more fun. The main question parents ask us is: **balance bike or training wheels?**",
        ),
        h2("Balance bikes"),
        p(
          "A balance bike has no pedals. Children sit and push along with their feet, then lift them and glide. They learn to **balance and steer first**, which is the hardest part of riding.",
        ),
        ul(
          "Best age: about 2 to 4 years.",
          "Light and easy to handle.",
          "Many children move to a pedal bike without ever needing training wheels.",
          "Builds confidence because feet can always touch the ground.",
        ),
        h2("Bikes with training wheels"),
        p(
          "A pedal bike with removable side wheels lets children learn **pedalling** first. It feels stable from day one, which many children enjoy.",
        ),
        ul(
          "Best age: about 3 to 6 years.",
          "Children can ride longer distances sooner.",
          "Training wheels come off later when the child is ready.",
          "Can take longer to learn balance once the side wheels are removed.",
        ),
        table(
          ["", "Balance bike", "Training wheels"],
          ["Starting age", "2+ years", "3+ years"],
          ["Learns first", "Balance and steering", "Pedalling"],
          ["Weight", "Very light", "Heavier"],
          ["Moving to a normal bike", "Usually quick", "Needs a learning phase"],
        ),
        note("Our advice: start with a balance bike for 2–3 year olds. For children 4 and older who want pedals, choose a 14 or 16 inch bike with training wheels.", "success"),
        h2("Getting the size right"),
        p(
          "Your child should sit on the saddle with both feet flat on the ground. Don't buy a bigger bike to grow into: a bike that is too big is scary and hard to control. See our [size guide](/blog/cycle-size-chart-by-age) for details.",
        ),
        h2("Safety first"),
        ul(
          "Always use a helmet that fits snugly. Make it a habit from the first ride.",
          "Practise in a park, society compound or empty ground, away from traffic.",
          "Check that the brakes are easy for small hands to squeeze.",
          "Wear closed shoes, not slippers.",
          "Stay close and praise effort, not just success.",
        ),
        h2("When to remove training wheels"),
        p(
          "When your child pedals confidently, steers smoothly and the side wheels barely touch the ground, it's time. Raise the training wheels a little first, then remove them. Practise on a gentle grassy slope for softer landings.",
        ),
        p("Browse our [kids bikes](/categories/kids-bikes), or visit the kids floor at our Adajan store where your child can try different sizes."),
        faq(
          q("What is the best age for a balance bike?", "Most children start on a balance bike between 2 and 3 years old."),
          q("Are balance bikes better than training wheels?", "Balance bikes usually help children learn to ride a normal bike faster because they learn balance first. Training wheels suit children who want to pedal right away."),
          q("What size bike should a 4 year old ride?", "Most 4 year olds fit a 12 or 14 inch bike. Your child should sit with both feet flat on the ground."),
        ),
        btn("Shop kids bikes", "/categories/kids-bikes"),
      ],
      seo: {
        title: "Balance Bike vs Training Wheels: First Bike Guide",
        description: "When to start, which first bike to choose and how to teach your child to ride safely. Kids bike advice from HM Cycle Surat.",
        keywords: "balance bike, training wheels, first bike for kids, kids cycle Surat",
        faqs: [
          q("Which is better for a 3 year old: balance bike or training wheels?", "A balance bike is usually better at age 3 because it teaches balance, the hardest part of riding."),
          q("Where can I buy kids cycles in Surat?", "HM Cycle's Adajan showroom has a full ground floor of kids bikes, and our Vesu branch stocks popular models."),
        ],
      },
    },

    /* 6 ---------------- Routes ---------------- */
    {
      key: "routes",
      title: "Popular Cycling Routes in and Around Surat",
      slug: "cycling-routes-in-surat",
      excerpt: "Favourite places to ride in Surat, from Dumas Road to the Tapi riverfront, with tips for safe group rides.",
      cover: photo("ridersRoad", 1600),
      category: "Riding in Surat",
      tags: ["routes", "Surat", "group rides"],
      daysAgo: 58,
      blocks: [
        p(
          "Surat's flat roads and sea breeze make it a lovely city to explore by cycle, especially early in the morning. Here are some places local riders enjoy. Always check traffic and road conditions before you go.",
        ),
        h2("Dumas Road and Dumas beach"),
        p(
          "One of the most popular rides in the city. The wide road towards Dumas is a favourite for early-morning groups. Roads are mostly smooth, and you can stop at the beach before heading back. Go early, as traffic builds up later in the day and on weekends.",
        ),
        h2("Gaurav Path and Piplod"),
        p(
          "Gaurav Path and the roads around Piplod are wide and well lit, which makes them good for beginners and evening fitness rides. They are close to Vesu, Althan and City Light, so they're easy to reach after work.",
        ),
        h2("Tapi riverfront area"),
        p(
          "Riding near the Tapi river gives you open views and a cool breeze, especially at sunrise. The areas around the riverfront and the city's bridges are popular for relaxed rides. Watch for pedestrians in the evenings.",
        ),
        h2("Sarthana side"),
        p(
          "Towards Sarthana, on the eastern side of the city, riders head out for slightly longer rides away from the city centre. It is a good choice when you want to build distance.",
        ),
        h2("Ubharat beach road"),
        p(
          "For experienced riders, a longer ride towards Ubharat beach gives a taste of the coastal countryside. It's best done in a group with a support plan, plenty of water and a puncture kit, because shops are fewer outside the city.",
        ),
        img(photo("peloton", 1600), "A group of cyclists riding together", "Group rides are safer and more fun"),
        h2("Tips for a safe ride"),
        ul(
          "Ride early: 5:30 to 8 am is cooler and traffic is light.",
          "Always wear a helmet and use lights in low light.",
          "Carry water, especially from March to June.",
          "Take a spare tube, a mini pump and your phone.",
          "Ride in single file on busy roads and use hand signals.",
          "Tell someone your route if you ride alone.",
        ),
        h2("Which bike for which ride?"),
        table(
          ["Ride type", "Suggested bike"],
          ["Relaxed city and riverfront rides", "Hybrid or city bike"],
          ["Fitness rides on smooth roads", "Road bike or fast hybrid"],
          ["Longer rides with rough patches", "Mountain bike or gravel-style hybrid"],
          ["Easy rides without the sweat", "E-bike"],
        ),
        p(
          "Planning your first long ride? Get a quick safety check at our workshop first, and pick up a helmet, lights and a lock from our [accessories](/accessories). Want to try a road or hybrid bike? [Book a test ride](/test-ride).",
        ),
        faq(
          q("Where can I go cycling in Surat?", "Popular choices include Dumas Road, Gaurav Path near Piplod, the Tapi riverfront area and, for longer rides, roads towards Sarthana and Ubharat."),
          q("What is the best time to cycle in Surat?", "Early morning, about 5:30 to 8 am, when it is cooler and traffic is light."),
          q("Are there cycling groups in Surat?", "Yes, several groups ride together regularly, especially on weekend mornings. Ask our store team for current group rides."),
        ),
        btn("Shop accessories", "/accessories"),
      ],
      seo: {
        title: "Best Cycling Routes in Surat | HM Cycle",
        description: "Popular places to cycle in Surat: Dumas Road, Gaurav Path, the Tapi riverfront and more, with safety tips for morning and group rides.",
        keywords: "cycling routes Surat, where to cycle in Surat, Dumas road cycling, cycling groups Surat",
        faqs: [
          q("Is Dumas Road good for cycling?", "Yes, it is one of Surat's most popular cycling roads, best ridden early in the morning before traffic builds."),
          q("What should I carry on a long cycle ride?", "Water, a spare tube, a mini pump, your phone, lights and a helmet."),
        ],
      },
    },
  ];

  return posts.map((post, i) => ({
    id: `post-${post.key}`,
    title: post.title,
    slug: post.slug,
    excerpt: post.excerpt,
    cover: post.cover,
    category: post.category,
    tags: post.tags,
    author: "HM Cycle Team",
    blocks: withIds(post.key, post.blocks),
    status: "PUBLISHED" as const,
    featured: i < 2,
    publishedAt: at(post.daysAgo, 9),
    seo: emptySeo(post.seo),
    createdAt: at(post.daysAgo, 9),
    updatedAt: at(post.daysAgo, 9),
  }));
}
