/* =========================================================
   Fitकारी website settings. Change things HERE only.
   Every button, price and contact detail on every page
   is filled in from this file.
   ========================================================= */
window.FITKARI = {

  /* Main button mode.
     'online'   = "Buy now" opens the online Buy page.
     'whatsapp' = "WhatsApp to buy" opens a WhatsApp chat instead.
     Use 'whatsapp' until Razorpay payments are switched on. */
  BUY_MODE: 'online',

  LINKS: {
    buy:      'https://bp-licences.bp-licence-server.workers.dev/buy',
    renew:    'https://bp-licences.bp-licence-server.workers.dev/renew',
    download: 'https://github.com/KovidhAggarwal/bathroom-planner-releases/releases/latest',
    /* [TO FILL] owner's WhatsApp number, 91 + 10 digits, no spaces */
    whatsapp: 'https://wa.me/91XXXXXXXXXX',
    /* [TO FILL] owner's phone number */
    phone:    'tel:+91XXXXXXXXXX'
  },

  /* Prices in rupees. Change them here and every page updates. */
  PRICES: {
    monthly: 999,
    yearly: 9999,
    computers: 2
  },

  /* Contact for brands and manufacturers */
  BRANDS: {
    name: 'Kovidh',
    email: 'kavi89agg@gmail.com'
  },

  /* [TO FILL] business details for Contact and policy pages */
  BUSINESS: {
    legalName: '[Business name]',
    address:   '[Shop / office address, City, Punjab, PIN]',
    phone:     '[+91 XXXXX XXXXX]',
    email:     'kavi89agg@gmail.com',
    gst:       '[GSTIN, if any]',
    refundDays: 7   /* used in the refund policy text */
  }
};
