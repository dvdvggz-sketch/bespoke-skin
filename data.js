/* BESPOKE SKIN — content and configuration data
   Everything the customer and the owner see lives here, in one place. */
window.BS_DATA = (function () {
  'use strict';

  var COUNTRIES = [
    { key: 'US', label: 'United States', region: 'US', currency: 'USD' },
    { key: 'CA', label: 'Canada', region: 'CA', currency: 'CAD' },
    { key: 'AU', label: 'Australia', region: 'AU', currency: 'AUD' },
    { key: 'IN', label: 'India', region: 'IN', currency: 'INR', alt: 'USD' },
    { key: 'ID', label: 'Indonesia', region: 'ID', currency: 'IDR', alt: 'USD' },
    { key: 'SA', label: 'Saudi Arabia', region: 'SA', currency: 'SAR', alt: 'USD' },
    { key: 'AE', label: 'United Arab Emirates', region: 'AE', currency: 'AED', alt: 'USD' },
    { key: 'QA', label: 'Qatar', region: 'QA', currency: 'QAR', alt: 'USD' },
    { key: 'GB', label: 'United Kingdom', region: 'EU', currency: 'GBP', alt: 'EUR' },
    { key: 'FR', label: 'France', region: 'EU', currency: 'EUR' },
    { key: 'DE', label: 'Germany', region: 'EU', currency: 'EUR' },
    { key: 'ES', label: 'Spain', region: 'EU', currency: 'EUR' },
    { key: 'EU', label: 'Other European country', region: 'EU', currency: 'EUR' }
  ];

  var REGIONS = [
    { code: 'US', name: 'United States', currency: 'USD' },
    { code: 'CA', name: 'Canada', currency: 'CAD' },
    { code: 'AU', name: 'Australia', currency: 'AUD' },
    { code: 'IN', name: 'India', currency: 'INR', alt: 'USD' },
    { code: 'ID', name: 'Indonesia', currency: 'IDR', alt: 'USD' },
    { code: 'SA', name: 'Saudi Arabia', currency: 'SAR', alt: 'USD' },
    { code: 'AE', name: 'United Arab Emirates', currency: 'AED', alt: 'USD' },
    { code: 'QA', name: 'Qatar', currency: 'QAR', alt: 'USD' },
    { code: 'EU', name: 'Europe', currency: 'EUR', alt: 'GBP', note: 'EUR · GBP for the United Kingdom' }
  ];

  /* Indicative conversion rates from USD. The PayPal invoice is issued in USD. */
  var RATES = { USD: 1, CAD: 1.37, AUD: 1.53, INR: 83.5, IDR: 15900, SAR: 3.75, AED: 3.67, QAR: 3.64, EUR: 0.93, GBP: 0.8 };
  var SYMBOL = { USD: '$', CAD: 'CA$', AUD: 'A$', INR: '\u20B9', IDR: 'Rp ', SAR: 'SAR ', AED: 'AED ', QAR: 'QAR ', EUR: '\u20AC', GBP: '\u00A3' };
  var DECIMALS = { USD: 2, CAD: 2, AUD: 2, INR: 0, IDR: 0, SAR: 2, AED: 2, QAR: 2, EUR: 2, GBP: 2 };

  var WEIGHT_TIERS = [
    { max: 500, label: 'Up to 500g' },
    { max: 1000, label: '501g \u2013 1kg' },
    { max: 1500, label: '1.01kg \u2013 1.5kg' },
    { max: 2000, label: '1.51kg \u2013 2kg' },
    { max: Infinity, label: 'Above 2kg' }
  ];

  var STATUSES = [
    'New Submission',
    'Under Review',
    'Recommendation in Preparation',
    'Recommendation Sent',
    'Awaiting Customer Decision',
    'Awaiting Payment',
    'Payment Completed',
    'Preparing Shipment',
    'Shipped',
    'Delivered',
    'Cancelled'
  ];

  var CATEGORIES = ['Cleanser', 'Toner', 'Essence', 'Serum', 'Ampoule', 'Moisturizer', 'Eye Cream', 'Sunscreen', 'Exfoliant', 'Treatment', 'Mask', 'Other'];

  var STEPS = [
    { n: 1, code: 'STEP 01', title: 'Basic Information', questions: [1, 2, 3, 4, 5] },
    { n: 2, code: 'STEP 02', title: 'Skin Type', questions: [6, 7, 8, 9, 10] },
    { n: 3, code: 'STEP 03', title: 'Skin Concerns', questions: [11, 12, 13] },
    { n: 4, code: 'STEP 04', title: 'Acne & Breakout Analysis', questions: [14, 15, 16, 17, 18] },
    { n: 5, code: 'STEP 05', title: 'Skin Sensitivity', questions: [19, 20, 21, 22, 23] },
    { n: 6, code: 'STEP 06', title: 'Hydration & Skin Condition', questions: [24, 25, 26] },
    { n: 7, code: 'STEP 07', title: 'Pigmentation & Aging Concerns', questions: [27, 28, 29] },
    { n: 8, code: 'STEP 08', title: 'Current Skincare Routine', questions: [30, 31, 32, 33, 34] },
    { n: 9, code: 'STEP 09', title: 'Lifestyle & Environment', questions: [35, 36, 37, 38, 39] },
    { n: 10, code: 'STEP 10', title: 'Product Preferences', questions: [40, 41, 42, 43, 44] },
    { n: 11, code: 'STEP 11', title: 'Budget', questions: [45, 46, 47] },
    { n: 12, code: 'STEP 12', title: 'Photographs', questions: [48] },
    { n: 13, code: 'STEP 13', title: 'Additional Information', questions: [49, 50] },
    { n: 14, code: 'STEP 14', title: 'Consent & Submission', questions: [] }
  ];

  /* All 50 questions and their answer options, verbatim from the brief. */
  var QUESTIONS = [
    /* STEP 01 */
    { id: 1, type: 'single', q: 'What is your age range?', options: ['Under 18', '18\u201324', '25\u201329', '30\u201334', '35\u201339', '40\u201344', '45\u201349', '50\u201359', '60 or older'] },
    { id: 2, type: 'select', q: 'Which country do you currently live in?', options: null },
    { id: 3, type: 'single', optional: true, q: 'Which is your gender? (Optional)', options: ['Female', 'Male', 'Prefer not to say', 'Other'] },
    { id: 4, type: 'single', q: 'How would you describe your skincare experience?', options: ['Beginner: I rarely use skincare products.', 'Basic: I use a cleanser and moisturizer.', 'Intermediate: I follow a regular skincare routine.', 'Advanced: I understand skincare ingredients and use multiple products.'] },
    { id: 5, type: 'single', q: 'How long have you been interested in Korean skincare?', options: ['I am completely new to it.', 'Less than 6 months.', '6 months to 1 year.', '1\u20133 years.', 'More than 3 years.'] },
    /* STEP 02 */
    { id: 6, type: 'single', q: 'How would you describe your overall skin type?', options: ['Dry skin', 'Oily skin', 'Combination skin', 'Normal skin', 'Sensitive skin', 'I am not sure.'] },
    { id: 7, type: 'single', q: 'How does your skin usually feel after washing your face and not applying any skincare products for approximately 20\u201330 minutes?', options: ['Very tight and dry.', 'Slightly tight.', 'Comfortable and balanced.', 'Oily or shiny.', 'Oily in some areas but dry in others.', 'I have never paid attention to this.'] },
    { id: 8, type: 'single', q: 'How does your skin usually look and feel in the afternoon?', options: ['Very oily and shiny.', 'Slightly oily.', 'Normal and balanced.', 'Dry or flaky.', 'Oily around my forehead, nose, and chin, but dry elsewhere.', 'It varies from day to day.'] },
    { id: 9, type: 'multi', q: 'Which areas of your face tend to become oily?', helper: 'Select all that apply.', exclusive: ['None'], options: ['Forehead', 'Nose', 'Chin', 'Cheeks', 'Entire face', 'None', 'Not sure'] },
    { id: 10, type: 'multi', q: 'Which areas of your face tend to feel dry?', helper: 'Select all that apply.', exclusive: ['None'], options: ['Forehead', 'Nose', 'Chin', 'Cheeks', 'Around the mouth', 'Entire face', 'None', 'Not sure'] },
    /* STEP 03 */
    { id: 11, type: 'multi', q: 'What are your main skin concerns?', helper: 'Select all that apply.', options: ['Acne and breakouts', 'Blackheads', 'Whiteheads', 'Small bumps and clogged pores', 'Redness', 'Skin sensitivity', 'Dryness and dehydration', 'Excessive oiliness', 'Uneven skin tone', 'Dark spots and hyperpigmentation', 'Post-acne marks', 'Enlarged pores', 'Fine lines and wrinkles', 'Loss of skin elasticity', 'Dullness', 'Rough skin texture', 'Flaking', 'Other'] },
    { id: 12, type: 'single', q: 'Which ONE concern is your highest priority?', options: ['Acne and breakouts', 'Blackheads and clogged pores', 'Redness and sensitivity', 'Dryness and dehydration', 'Dark spots and uneven skin tone', 'Fine lines and wrinkles', 'Pores and skin texture', 'Oil control', 'General skin health', 'Other'] },
    { id: 13, type: 'single', q: 'How long have you experienced your main skin concern?', options: ['Less than one month', '1\u20133 months', '3\u20136 months', '6\u201312 months', 'More than one year', 'It has been present for as long as I can remember.'] },
    /* STEP 04 */
    { id: 14, type: 'single', q: 'Do you currently experience acne or breakouts?', options: ['Frequently', 'Occasionally', 'Rarely', 'Never'] },
    { id: 15, type: 'multi', q: 'What types of breakouts do you usually experience?', helper: 'Select all that apply.', exclusive: ['I am not sure.', 'I do not experience breakouts.'], options: ['Blackheads: small dark dots, usually around the nose.', 'Whiteheads: small white or skin-colored bumps beneath the skin surface.', 'Small clogged bumps: many tiny bumps that make the skin feel uneven.', 'Red pimples: raised red bumps without visible pus.', 'Pus-filled pimples: red bumps with a white or yellow center.', 'Deep, painful bumps: larger bumps that feel painful beneath the skin.', 'Small bumps around hair follicles.', 'I am not sure.', 'I do not experience breakouts.'] },
    { id: 16, type: 'multi', q: 'Where do you usually experience breakouts?', helper: 'Select all that apply.', options: ['Forehead', 'Nose', 'Cheeks', 'Chin', 'Jawline', 'Around the mouth', 'Entire face', 'Other'] },
    { id: 17, type: 'single', q: 'How often do you experience new breakouts?', options: ['Almost every day', 'Several times a week', 'Once a week', 'A few times a month', 'Rarely'] },
    { id: 18, type: 'single', q: 'Do your breakouts leave marks after they disappear?', options: ['Red marks', 'Brown or dark marks', 'Both red and dark marks', 'Indented or raised scars', 'No visible marks', 'Not sure'] },
    /* STEP 05 */
    { id: 19, type: 'single', q: 'Does your skin react easily to skincare products?', options: ['Very easily', 'Sometimes', 'Rarely', 'Never', 'Not sure'] },
    { id: 20, type: 'multi', q: 'Have you experienced any of the following after applying skincare products?', helper: 'Select all that apply.', exclusive: ['No reactions'], options: ['Burning sensation', 'Stinging', 'Itching', 'Redness', 'Swelling', 'Dryness or peeling', 'Small bumps or breakouts', 'No reactions', 'Not sure'] },
    { id: 21, type: 'multi', q: 'Does your skin react to environmental conditions?', helper: 'Select all that apply.', exclusive: ['My skin rarely reacts to environmental conditions.'], options: ['Cold weather', 'Hot weather', 'Sun exposure', 'Wind', 'Dry indoor environments', 'Sudden temperature changes', 'My skin rarely reacts to environmental conditions.'] },
    { id: 22, type: 'multi', q: 'Are there any ingredients or products you already know you cannot tolerate?', helper: 'Select all that apply.', exclusive: ['No known ingredients.'], options: ['No known ingredients.', 'Fragrance', 'Essential oils', 'Alcohol-containing products', 'Certain preservatives', 'Specific ingredients (please specify).', 'Other (please specify).'],
      extraText: { key: 'q22_text', label: 'Please specify the ingredients or products (optional)', placeholder: 'e.g. Tea tree oil, strong fragrance, denatured alcohol', whenAny: ['Specific ingredients (please specify).', 'Other (please specify).'] } },
    { id: 23, type: 'single', q: 'Have you ever experienced a diagnosed allergy to a cosmetic ingredient?', options: ['Yes', 'No', 'Not sure'],
      extraText: { key: 'q23_text', label: 'Please describe the ingredient and the reaction you experienced (optional)', placeholder: 'Ingredient and the reaction you noticed', whenEquals: 'Yes' } },
    /* STEP 06 */
    { id: 24, type: 'single', q: 'How does your skin feel throughout the day?', options: ['Comfortable and hydrated.', 'Tight and dry.', 'Oily but still feels dehydrated.', 'Both oily and dry depending on the area.', 'It changes frequently.'] },
    { id: 25, type: 'multi', q: 'Do you experience any of the following?', helper: 'Select all that apply.', exclusive: ['None of these'], options: ['Flaky skin', 'Rough texture', 'Tightness after cleansing', 'Makeup separating or clinging to dry patches', 'Excessive shine', 'Dehydrated appearance', 'None of these'] },
    { id: 26, type: 'single', q: 'How would you describe your skin\u2019s overall texture?', options: ['Smooth', 'Slightly rough', 'Uneven', 'Bumpy', 'Very rough or flaky', 'Not sure'] },
    /* STEP 07 */
    { id: 27, type: 'multi', q: 'Do you have any concerns about pigmentation or uneven skin tone?', helper: 'Select all that apply.', exclusive: ['No pigmentation concerns'], options: ['Dark spots', 'Sun spots', 'Post-acne dark marks', 'Uneven overall skin tone', 'Freckles', 'No pigmentation concerns', 'Not sure'] },
    { id: 28, type: 'multi', q: 'Do you have any concerns about skin aging?', helper: 'Select all that apply.', exclusive: ['No aging concerns at the moment'], options: ['Fine lines', 'Deeper wrinkles', 'Loss of firmness', 'Loss of elasticity', 'Dullness', 'No aging concerns at the moment'] },
    { id: 29, type: 'single', q: 'Which area would you most like to improve?', options: ['Forehead', 'Around the eyes', 'Cheeks', 'Around the mouth', 'Neck', 'Entire face', 'Other'] },
    /* STEP 08 */
    { id: 30, type: 'multi', q: 'Which products do you currently use?', helper: 'Select all that apply.', exclusive: ['I currently do not use skincare products.'], options: ['Facial cleanser', 'Toner', 'Essence', 'Serum', 'Ampoule', 'Moisturizer', 'Eye cream', 'Sunscreen', 'Exfoliating products', 'Acne treatment products', 'Face masks', 'I currently do not use skincare products.'] },
    { id: 31, type: 'textarea', optional: true, q: 'Please list the skincare products you currently use.', helper: 'Optional', placeholder: 'Brand and product names, if you know them' },
    { id: 32, type: 'single', q: 'How many steps are in your current skincare routine?', options: ['1\u20132 steps', '3\u20134 steps', '5\u20136 steps', '7 or more steps', 'I do not have a regular routine.'] },
    { id: 33, type: 'single', q: 'Have you used Korean skincare products before?', options: ['Yes, regularly.', 'Yes, a few times.', 'No, never.'] },
    { id: 34, type: 'multi', q: 'Have you experienced problems with any skincare products in the past?', helper: 'Select all that apply.', exclusive: ['No problems'], options: ['Breakouts', 'Irritation', 'Redness', 'Excessive dryness', 'Excessive oiliness', 'No problems', 'Other'],
      extraText: { key: 'q34_text', label: 'Product names and details (optional)', placeholder: 'Which products caused a problem, and what happened?', always: true } },
    /* STEP 09 */
    { id: 35, type: 'single', q: 'How would you describe the climate where you live?', options: ['Hot and humid', 'Hot and dry', 'Cold and dry', 'Cold and humid', 'Temperate', 'Varies significantly by season'] },
    { id: 36, type: 'single', q: 'How much time do you spend outdoors on an average day?', options: ['Less than 30 minutes', '30 minutes to 1 hour', '1\u20133 hours', 'More than 3 hours'] },
    { id: 37, type: 'single', q: 'How often do you wear sunscreen?', options: ['Every day', 'Most days', 'Only when going outdoors', 'Occasionally', 'Never'] },
    { id: 38, type: 'single', q: 'How would you describe your sleep schedule?', options: ['Regular', 'Somewhat irregular', 'Very irregular'] },
    { id: 39, type: 'single', q: 'How would you describe your daily stress level?', options: ['Low', 'Moderate', 'High', 'Very high', 'Prefer not to say'] },
    /* STEP 10 */
    { id: 40, type: 'single', q: 'What type of skincare texture do you prefer?', options: ['Lightweight watery textures', 'Gel textures', 'Lightweight lotions', 'Creamy moisturizers', 'Rich and thick creams', 'No preference'] },
    { id: 41, type: 'single', q: 'Do you prefer fragrance-free products?', options: ['Yes, fragrance-free only.', 'Prefer fragrance-free.', 'No preference.', 'I enjoy scented products.'] },
    { id: 42, type: 'single', q: 'What kind of skincare routine would you prefer?', options: ['Minimal routine: 2\u20133 products.', 'Balanced routine: 4\u20135 products.', 'Detailed routine: 6\u20138 products.', 'No preference. Recommend what is necessary.'] },
    { id: 43, type: 'textarea', optional: true, q: 'Are there any ingredients or product types you specifically want included?', helper: 'Optional', placeholder: 'e.g. Centella, niacinamide, a gentle exfoliant' },
    { id: 44, type: 'textarea', optional: true, q: 'Are there any ingredients or product types you specifically want to avoid?', helper: 'Optional', placeholder: 'e.g. essential oils, physical scrubs, retinol' },
    /* STEP 11 */
    { id: 45, type: 'single', q: 'What is your total preferred budget for your personalized skincare selection?', options: ['USD $30\u201350', 'USD $50\u201380', 'USD $80\u2013120', 'USD $120\u2013180', 'USD $180\u2013250', 'USD $250 or more', 'Custom budget'],
      extraInput: { key: 'q45_custom', label: 'Your preferred budget (USD)', prefix: 'USD $', placeholder: 'e.g. 150', whenEquals: 'Custom budget', type: 'number' } },
    { id: 46, type: 'single', q: 'Does your selected budget include international shipping?', options: ['Yes, the total must include shipping.', 'No, shipping can be added separately.', 'I am flexible.'] },
    { id: 47, type: 'single', q: 'Would you prefer to purchase all recommended products or only selected items?', options: ['All recommended products.', 'Only the most essential products.', 'I would like to choose individual products.', 'I would like to review the recommendations first.'] },
    /* STEP 12 */
    { id: 48, type: 'single', q: 'Would you like to upload photographs of your skin to help with the recommendation process?', options: ['Yes', 'No'] },
    /* STEP 13 */
    { id: 49, type: 'textarea', optional: true, q: 'Is there anything else you would like us to know about your skin?', helper: 'Optional', placeholder: 'Anything that would help us understand your skin' },
    { id: 50, type: 'textarea', optional: true, q: 'What would you most like to achieve with your personalized skincare routine?', helper: 'Optional', placeholder: 'e.g. fewer breakouts, calmer skin, a simple routine I can keep' }
  ];

  var PHOTO_TEXT = 'Please upload clear photographs taken in natural lighting without makeup or beauty filters whenever possible. Avoid harsh lighting and excessive editing. Photographs are optional and are used only to help understand visible skin conditions. They cannot establish a medical diagnosis.';

  var PHOTO_SLOTS = [
    { key: 'front', label: 'Front-facing photograph' },
    { key: 'left', label: 'Left-side photograph' },
    { key: 'right', label: 'Right-side photograph' }
  ];

  var CONSENTS = [
    { key: 'A', required: true, title: 'Personal Information Consent',
      text: 'I understand that my personal information, including my name, email address, country of residence, and submitted questionnaire responses, will be collected and processed for the purpose of providing personalized skincare recommendations and managing my service request.',
      box: 'I agree to the collection and use of my personal information as described in the Privacy Policy.' },
    { key: 'B', required: true, title: 'Skin Information and Photograph Consent',
      text: 'I understand that information about my skin condition, skincare concerns, product reactions, and any photographs I voluntarily submit may be used to prepare personalized cosmetic product recommendations.',
      box: 'I consent to the collection and use of my submitted skin information and photographs for this purpose.' },
    { key: 'C', required: true, title: 'Service Disclaimer',
      text: 'I understand that this service provides cosmetic product recommendations only. It does not provide medical diagnosis, treatment, or professional medical advice. Product recommendations are based on the information I voluntarily provide, and individual results may vary.',
      box: 'I have read and understood this disclaimer.' },
    { key: 'D', required: false, title: 'Marketing Consent (Optional)',
      text: 'I would like to receive occasional updates, skincare tips, and promotional information.',
      box: 'I agree to receive marketing communications.' }
  ];

  /* FAQ — Q7 answer is completed at runtime with the processing time the owner sets. */
  var FAQS = [
    { q: 'What makes this service different from a regular skincare store?', a: 'We don\u2019t simply offer a large selection of products and leave you to figure everything out. We personally review your skin profile and select Korean skincare products based on your individual concerns, preferences, and budget.' },
    { q: 'Do I have to purchase all recommended products?', a: 'No. You can select only the products you want.' },
    { q: 'Do you keep products in stock?', a: 'Products are purchased after the customer confirms their selection and completes payment, subject to availability.' },
    { q: 'Why is international shipping charged separately?', a: 'Products are individually selected and shipped from South Korea. Shipping costs depend on destination, package weight, dimensions, and the shipping method.' },
    { q: 'Can you guarantee that a product will work for my skin?', a: 'No. Individual skin responses vary. Our recommendations are based on the information you provide and are not medical diagnoses or guarantees of results.' },
    { q: 'Can I submit the questionnaire without uploading photographs?', a: 'Yes. Photographs are optional.' },
    { q: 'How long does it take to receive my recommendation?', a: '', dynamic: 'reviewTime' },
    { q: 'Can I request products within a specific budget?', a: 'Yes. You can choose your preferred budget before submitting your skin profile.' },
    { q: 'Can I purchase only the essential products?', a: 'Yes. You can select individual products from your personalized recommendation.' },
    { q: 'Which countries do you ship to?', a: 'We aim to support international shipping to India, Canada, Australia, the United Kingdom, and eligible European destinations, as well as the United States, Indonesia, Saudi Arabia, the United Arab Emirates, and Qatar. Shipping availability depends on product and destination restrictions.' }
  ];

  /* ---------- Product catalog (the owner's working product database) ---------- */
  var CATALOG = [
    { id: 'c01', name: 'Heartleaf Pore Control Cleansing Oil', brand: 'Anua', category: 'Cleanser', priceUsd: 19, weightG: 240, art: 'pump', tone: 'sand', availability: 'In stock in Korea', origin: 'South Korea',
      main: 'Heartleaf (Houttuynia Cordata) Extract, Jojoba Seed Oil, Grape Seed Oil',
      full: 'Ethylhexyl Palmitate, Sorbeth-30 Tetraoleate, Triethylhexanoin, Glycine Soja (Soybean) Oil, Houttuynia Cordata Extract, Simmondsia Chinensis (Jojoba) Seed Oil, Vitis Vinifera (Grape) Seed Oil, Tocopherol',
      desc: 'A lightweight cleansing oil that melts sunscreen, sebum and makeup while heartleaf extract helps soothe the skin.',
      usage: 'Dispense 1\u20132 pumps onto dry hands and massage over a dry face for 30\u201360 seconds. Add a little water to emulsify into a milky lather, rinse thoroughly, and follow with your water-based cleanser if desired.',
      purpose: 'First-step cleanser \u2014 removes sunscreen, excess sebum and pore buildup without stripping.',
      frequency: 'Every evening.',
      when: 'Evening',
      precautions: 'For external use only. Avoid contact with the eyes. Discontinue use if irritation occurs. Patch test before first use.',
      notes: 'Fragrance-free formula. Popular with combination and oily skin.' },
    { id: 'c02', name: 'Heartleaf 77% Soothing Toner', brand: 'Anua', category: 'Toner', priceUsd: 22, weightG: 300, art: 'toner', tone: 'sage', availability: 'In stock in Korea', origin: 'South Korea',
      main: 'Houttuynia Cordata Extract (77%), Panthenol, Allantoin',
      full: 'Houttuynia Cordata Extract, Water, 1,2-Hexanediol, Glycerin, Betaine, Panthenol, Allantoin, Sodium Hyaluronate, Centella Asiatica Extract',
      desc: 'A watery, fragrance-free toner with 77% heartleaf extract to calm visible redness and rebalance skin after cleansing.',
      usage: 'After cleansing, apply a few drops to your palms and gently press into the skin. Follow with essence or moisturizer.',
      purpose: 'Soothing and hydrating toner that calms redness.',
      frequency: 'Morning and evening.',
      when: 'Morning & Evening',
      precautions: 'For external use only. Stop use if rash or irritation develops. Patch test before first use.',
      notes: '' },
    { id: 'c03', name: 'Advanced Snail 96 Mucin Power Essence', brand: 'COSRX', category: 'Essence', priceUsd: 17, weightG: 150, art: 'essence', tone: 'pearl', availability: 'In stock in Korea', origin: 'South Korea',
      main: 'Snail Secretion Filtrate (96%), Sodium Hyaluronate, Allantoin, Panthenol',
      full: 'Snail Secretion Filtrate, Betaine, Butylene Glycol, 1,2-Hexanediol, Sodium Hyaluronate, Panthenol, Arginine, Allantoin, Ethyl Hexanediol, Sodium Polyacrylate, Carbomer, Phenoxyethanol',
      desc: 'A light, silky gel essence that layers hydration and supports skin recovery \u2014 a long-time favourite for post-acne marks.',
      usage: 'After toner, apply 1\u20132 pumps over the face and pat gently until absorbed. Follow with moisturizer.',
      purpose: 'Hydrating essence that supports skin recovery and post-acne marks.',
      frequency: 'Morning and evening.',
      when: 'Morning & Evening',
      precautions: 'Contains snail mucin \u2014 avoid if you have a known allergy to molluscs. Discontinue if irritation occurs.',
      notes: '' },
    { id: 'c04', name: 'Glow Deep Serum: Rice + Alpha-Arbutin', brand: 'Beauty of Joseon', category: 'Serum', priceUsd: 17, weightG: 95, art: 'dropper', tone: 'sand', availability: 'In stock in Korea', origin: 'South Korea',
      main: 'Rice Extract (68%), Alpha-Arbutin (2%), Panthenol',
      full: 'Oryza Sativa (Rice) Extract, Water, Glycerin, Butylene Glycol, Alpha-Arbutin, 1,2-Hexanediol, Panthenol, Sodium Hyaluronate, Chamomilla Recutita Flower Extract',
      desc: 'A lightweight brightening serum with rice extract and alpha-arbutin to even the look of dark marks.',
      usage: 'After toner, apply 2\u20133 drops to the face and pat in. Follow with moisturizer and sunscreen.',
      purpose: 'Brightening serum for uneven tone and dark marks.',
      frequency: 'Morning and evening.',
      when: 'Morning & Evening',
      precautions: 'Use sunscreen daily when using brightening products. Patch test before first use.',
      notes: '' },
    { id: 'c05', name: 'Relief Sun: Rice + Probiotics SPF50+ PA++++', brand: 'Beauty of Joseon', category: 'Sunscreen', priceUsd: 18, weightG: 80, art: 'tube', tone: 'mist', availability: 'In stock in Korea', origin: 'South Korea',
      main: 'Rice Extract (30%), Bacillus Ferment, Niacinamide, Panthenol',
      full: 'Water, Oryza Sativa (Rice) Extract, Dibutyl Adipate, Propanediol, Diethylamino Hydroxybenzoyl Hexyl Benzoate, Polymethylsilsesquioxane, Ethylhexyl Triazone, Niacinamide, Methylene Bis-Benzotriazolyl Tetramethylbutylphenol, Coco-Caprylate/Caprate, Bacillus Ferment, Panthenol, Glycerin',
      desc: 'A lightweight, lotion-like chemical sunscreen with SPF50+ PA++++ that leaves no white cast.',
      usage: 'Apply generously as the last step of your morning routine, at least 15 minutes before sun exposure. Reapply every 2 hours when outdoors.',
      purpose: 'Daily broad-spectrum sun protection \u2014 helps prevent new dark marks.',
      frequency: 'Every morning; reapply when outdoors for long periods.',
      when: 'Morning',
      precautions: 'For external use only. Avoid the eye area. Do not use on broken or irritated skin.',
      notes: '' },
    { id: 'c06', name: 'Oat-in Calming Gel Cream', brand: 'Purito', category: 'Moisturizer', priceUsd: 20, weightG: 145, art: 'jar', tone: 'pearl', availability: 'In stock in Korea', origin: 'South Korea',
      main: 'Oat Seed Water (77%), Squalane, Panthenol',
      full: 'Avena Sativa (Oat) Seed Water, Water, Glycerin, Squalane, Panthenol, 1,2-Hexanediol, Carbomer, Allantoin, Ethylhexylglycerin',
      desc: 'A cooling, lightweight gel cream with 77% oat seed water that calms and moistens without a heavy finish.',
      usage: 'After essence, apply a small amount over the face and neck morning and evening.',
      purpose: 'Lightweight gel moisturizer that soothes and strengthens the barrier.',
      frequency: 'Morning and evening.',
      when: 'Morning & Evening',
      precautions: 'For external use only. Discontinue use if irritation occurs. Patch test before first use.',
      notes: '' },
    { id: 'c07', name: 'BHA Blackhead Power Liquid', brand: 'COSRX', category: 'Exfoliant', priceUsd: 16, weightG: 140, art: 'toner', tone: 'slate', availability: 'In stock in Korea', origin: 'South Korea',
      main: 'Betaine Salicylate (4%), Niacinamide, Sodium Hyaluronate',
      full: 'Salix Alba (Willow) Bark Water, Butylene Glycol, Betaine Salicylate, Niacinamide, Sodium Hyaluronate, 1,2-Hexanediol, Panthenol, Allantoin',
      desc: 'A gentle liquid exfoliant with betaine salicylate that dissolves pore buildup and helps keep blackheads in check.',
      usage: 'After cleansing, soak a cotton pad and gently wipe over areas with blackheads and clogged pores, then follow with toner. Use only in the evening.',
      purpose: 'Leave-on exfoliating treatment for blackheads and clogged pores.',
      frequency: '2\u20133 evenings a week; increase slowly only if skin tolerates it.',
      when: 'Evening',
      precautions: 'Do not use on the same night as other exfoliating acids or retinoids. Always use sunscreen the next day. Avoid broken or irritated skin.',
      notes: '' },
    { id: 'c08', name: 'Madagascar Centella Ampoule', brand: 'SKIN1004', category: 'Ampoule', priceUsd: 19, weightG: 135, art: 'ampoule', tone: 'sage', availability: 'In stock in Korea', origin: 'South Korea',
      main: 'Centella Asiatica Extract (100%)',
      full: 'Centella Asiatica Extract',
      desc: 'A single-ingredient ampoule with centella asiatica extract to calm sensitive, stressed skin.',
      usage: 'After toner, apply 2\u20133 drops and pat in. Follow with moisturizer.',
      purpose: 'Barrier-soothing ampoule for sensitive or easily irritated skin.',
      frequency: 'Morning and evening.',
      when: 'Morning & Evening',
      precautions: 'For external use only. Patch test before first use.',
      notes: '' },
    { id: 'c09', name: 'Water Bank Blue Hyaluronic Cream', brand: 'Laneige', category: 'Moisturizer', priceUsd: 32, weightG: 110, art: 'jar', tone: 'mist', availability: 'In stock in Korea', origin: 'South Korea',
      main: 'Blue Hyaluronic Acid, Ceramide, Squalane',
      full: 'Water, Glycerin, Squalane, Sodium Hyaluronate, Ceramide NP, 1,2-Hexanediol, Panthenol, Dimethicone',
      desc: 'A medium-weight cream with hyaluronic acid and ceramides for lasting moisture.',
      usage: 'Apply over the face and neck as the last moisturizing step, morning and evening.',
      purpose: 'Moisturizer for dry or dehydrated skin.',
      frequency: 'Morning and evening.',
      when: 'Morning & Evening',
      precautions: 'For external use only. Discontinue use if irritation occurs.',
      notes: '' },
    { id: 'c10', name: 'DIVE-IN Low Molecular Hyaluronic Acid Serum', brand: 'Torriden', category: 'Serum', priceUsd: 19, weightG: 100, art: 'dropper', tone: 'pearl', availability: 'In stock in Korea', origin: 'South Korea',
      main: 'Low Molecular Hyaluronic Acid (5D complex), Panthenol, Allantoin',
      full: 'Water, Butylene Glycol, Glycerin, Sodium Hyaluronate, Hydrolyzed Hyaluronic Acid, Panthenol, Allantoin, 1,2-Hexanediol',
      desc: 'A water-light hydrating serum that layers moisture without stickiness.',
      usage: 'After toner, apply 2\u20133 drops over the face and pat in. Follow with moisturizer.',
      purpose: 'Hydration serum for dehydrated skin.',
      frequency: 'Morning and evening.',
      when: 'Morning & Evening',
      precautions: 'For external use only. Patch test before first use.',
      notes: '' },
    { id: 'c11', name: 'No.3 Super Glowing Essence Toner', brand: 'Numbuzin', category: 'Toner', priceUsd: 24, weightG: 260, art: 'toner', tone: 'clay', availability: 'In stock in Korea', origin: 'South Korea',
      main: '50 Fermented Ingredients, Niacinamide',
      full: 'Water, Glycerin, Butylene Glycol, Niacinamide, Saccharomyces Ferment Filtrate, 1,2-Hexanediol, Panthenol',
      desc: 'A rich essence-toner with fermented ingredients and niacinamide for a glowier, more even look.',
      usage: 'Apply 2\u20133 layers with your hands after cleansing, then continue with your routine.',
      purpose: 'Brightening and hydrating essence toner.',
      frequency: 'Morning and evening.',
      when: 'Morning & Evening',
      precautions: 'For external use only. Discontinue use if irritation occurs.',
      notes: '' },
    { id: 'c12', name: 'Birch Juice Moisturizing Sunscreen SPF50+ PA++++', brand: 'Round Lab', category: 'Sunscreen', priceUsd: 19, weightG: 80, art: 'tube', tone: 'sage', availability: 'In stock in Korea', origin: 'South Korea',
      main: 'Birch Sap (Betula Platyphylla Japonica Juice), Hyaluronic Acid, Panthenol',
      full: 'Water, Betula Platyphylla Japonica Juice, Dibutyl Adipate, Propanediol, Diethylamino Hydroxybenzoyl Hexyl Benzoate, Ethylhexyl Triazone, Glycerin, Sodium Hyaluronate, Panthenol',
      desc: 'A moisturizing chemical sunscreen with birch sap, SPF50+ PA++++ \u2014 suited to dry or combination skin.',
      usage: 'Apply generously as the last step of your morning routine. Reapply every 2 hours when outdoors.',
      purpose: 'Hydrating daily sun protection.',
      frequency: 'Every morning.',
      when: 'Morning',
      precautions: 'For external use only. Avoid the eye area. Do not use on broken or irritated skin.',
      notes: '' }
  ];

  /* ---------- Sample submission + sample selection (preview before any real profile exists) ---------- */
  var DEMO = {
    ref: 'BSK-20261222-001',
    isSample: true,
    createdAt: '2026-12-22T05:20:00.000Z',
    submittedDate: 'December 22, 2026',
    name: 'Sample Client',
    email: 'sample@example.com',
    countryKey: 'US',
    statusIndex: 4,
    questionnaireStatus: 'Submitted',
    published: true,
    privateNotes: '',
    consents: { A: true, B: true, C: true, D: false },
    answers: {
      '1': '25\u201329', '2': 'US', '3': 'Female',
      '4': 'Intermediate: I follow a regular skincare routine.',
      '5': '1\u20133 years.',
      '6': 'Combination skin',
      '7': 'Slightly tight.',
      '8': 'Oily around my forehead, nose, and chin, but dry elsewhere.',
      '9': ['Forehead', 'Nose', 'Chin'],
      '10': ['Cheeks'],
      '11': ['Acne and breakouts', 'Blackheads', 'Small bumps and clogged pores', 'Enlarged pores', 'Post-acne marks', 'Redness'],
      '12': 'Blackheads and clogged pores',
      '13': 'More than one year.',
      '14': 'Occasionally',
      '15': ['Blackheads: small dark dots, usually around the nose.', 'Small clogged bumps: many tiny bumps that make the skin feel uneven.'],
      '16': ['Nose', 'Chin'],
      '17': 'A few times a month',
      '18': 'Red marks',
      '19': 'Sometimes',
      '20': ['Redness', 'Small bumps or breakouts'],
      '21': ['Cold weather', 'Wind'],
      '22': ['Fragrance'],
      '23': 'No',
      '24': 'Both oily and dry depending on the area.',
      '25': ['Tightness after cleansing', 'Excessive shine'],
      '26': 'Slightly rough',
      '27': ['Post-acne dark marks'],
      '28': ['No aging concerns at the moment'],
      '29': 'Cheeks',
      '30': ['Facial cleanser', 'Toner', 'Moisturizer', 'Sunscreen'],
      '31': 'A foaming cleanser, a hyaluronic toner and a light gel moisturizer from a local drugstore.',
      '32': '3\u20134 steps',
      '33': 'Yes, a few times.',
      '34': ['No problems'],
      '35': 'Temperate',
      '36': '30 minutes to 1 hour',
      '37': 'Most days',
      '38': 'Somewhat irregular',
      '39': 'Moderate',
      '40': 'Lightweight lotions',
      '41': 'Prefer fragrance-free.',
      '42': 'Balanced routine: 4\u20135 products.',
      '43': '',
      '44': '',
      '45': 'USD $80\u2013120',
      '46': 'No, shipping can be added separately.',
      '47': 'I would like to choose individual products.',
      '48': 'No',
      '49': '',
      '50': 'A calmer, clearer complexion with fewer clogged pores and a simple routine I can keep up every day.'
    },
    photos: {},
    checklist: {},
    recommendation: {
      publishedAt: '2026-12-22T09:00:00.000Z',
      shippingOverride: null,
      products: [
        { rid: 'r1', catalogId: 'c01', name: 'Heartleaf Pore Control Cleansing Oil', brand: 'Anua', category: 'Cleanser', priceUsd: 19, weightG: 240, art: 'pump', tone: 'sand', volume: '200 ml',
          main: 'Heartleaf (Houttuynia Cordata) Extract, Jojoba Seed Oil, Grape Seed Oil',
          reason: 'An oil cleanser is the gentlest way to lift sunscreen, sebum and the clogged-pore buildup you described around your nose and chin. Heartleaf extract also helps calm the redness you notice after breakouts. It is fragrance-free and light enough for combination skin.',
          purpose: 'First-step evening cleanser that clears pores without stripping.',
          usage: 'Dispense 1\u20132 pumps onto dry hands and massage over a dry face for 30\u201360 seconds. Add a little water to emulsify, rinse thoroughly, then follow with your water-based cleanser.',
          frequency: 'Every evening.',
          when: 'Evening', precautions: 'For external use only. Avoid contact with the eyes. Discontinue use if irritation occurs. Patch test before first use.', internalNote: '' },
        { rid: 'r2', catalogId: 'c07', name: 'BHA Blackhead Power Liquid', brand: 'COSRX', category: 'Exfoliant', priceUsd: 16, weightG: 140, art: 'toner', tone: 'slate', volume: '100 ml',
          main: 'Betaine Salicylate (4%), Niacinamide, Sodium Hyaluronate',
          reason: 'Your highest priority is blackheads and clogged pores, so this is the product doing the most direct work for you. Betaine salicylate, a gentler relative of salicylic acid, dissolves buildup inside the pore while niacinamide helps with post-acne marks. Because your skin reacts sometimes, we placed it at two to three evenings a week rather than nightly.',
          purpose: 'Leave-on exfoliating treatment for blackheads and clogged pores.',
          usage: 'After cleansing, soak a cotton pad and gently wipe over the nose, chin and forehead. Follow with toner. Use only in the evening, and never on the same night as other exfoliating acids.',
          frequency: '2\u20133 evenings a week; increase slowly only if your skin stays comfortable.',
          when: 'Evening', precautions: 'Do not use on the same night as other exfoliating acids or retinoids. Always use sunscreen the next day. Avoid broken or irritated skin.', internalNote: '' },
        { rid: 'r3', catalogId: 'c02', name: 'Heartleaf 77% Soothing Toner', brand: 'Anua', category: 'Toner', priceUsd: 22, weightG: 300, art: 'toner', tone: 'sage', volume: '250 ml',
          main: 'Houttuynia Cordata Extract (77%), Panthenol, Allantoin',
          reason: 'A fragrance-free, watery toner that calms the visible redness you notice after breakouts and keeps skin comfortable after cleansing. It layers well with your BHA evenings and matches the lightweight, watery textures you prefer.',
          purpose: 'Soothing toner that calms redness and rebalances skin after cleansing.',
          usage: 'After cleansing, apply a few drops to your palms and gently press into the skin. On BHA evenings, use it right after the BHA liquid.',
          frequency: 'Morning and evening.',
          when: 'Morning & Evening', precautions: 'For external use only. Stop use if rash or irritation develops. Patch test before first use.', internalNote: '' },
        { rid: 'r4', catalogId: 'c06', name: 'Oat-in Calming Gel Cream', brand: 'Purito', category: 'Moisturizer', priceUsd: 20, weightG: 145, art: 'jar', tone: 'pearl', volume: '100 ml',
          main: 'Oat Seed Water (77%), Squalane, Panthenol',
          reason: 'A gel cream is enough moisture for the oilier areas around your forehead and nose, yet still comfortable on the drier cheeks. Oat seed water and squalane support your skin barrier without a heavy finish, and there is no fragrance to trouble your reactive skin.',
          purpose: 'Lightweight gel moisturizer that soothes and supports the skin barrier.',
          usage: 'After your essence or toner, apply a small amount over the face and neck. Use a little more on the cheeks if they feel tight.',
          frequency: 'Morning and evening.',
          when: 'Morning & Evening', precautions: 'For external use only. Discontinue use if irritation occurs. Patch test before first use.', internalNote: '' },
        { rid: 'r5', catalogId: 'c05', name: 'Relief Sun: Rice + Probiotics SPF50+ PA++++', brand: 'Beauty of Joseon', category: 'Sunscreen', priceUsd: 18, weightG: 80, art: 'tube', tone: 'mist', volume: '50 ml',
          main: 'Rice Extract (30%), Bacillus Ferment, Niacinamide, Panthenol',
          reason: 'You already wear sunscreen on most days and spend 30 to 60 minutes outdoors, so daily SPF is the most important step for preventing new dark marks from the breakouts you still get. This one has a light lotion finish that suits combination skin and leaves no white cast.',
          purpose: 'Daily broad-spectrum sun protection \u2014 helps prevent new dark marks.',
          usage: 'Apply generously as the last step of your morning routine, at least 15 minutes before going outside. Reapply every two hours when outdoors for long periods.',
          frequency: 'Every morning; reapply when outdoors for long periods.',
          when: 'Morning', precautions: 'For external use only. Avoid the eye area. Do not use on broken or irritated skin.', internalNote: '' }
      ]
    },
    order: null,
    sampleSelection: null
  };

  /* ---------- Internal customs & regulatory checklists (owner only, never shown to customers) ---------- */
  var CHECKLIST_COMMON = [
    '모든 제품: 영문 전성분(INCI) 표기 및 주의사항 출력물 준비',
    '모든 제품: 유통기한 · 개봉 후 사용기한(PAO) 구매 전 확인',
    '액체류 · 알코올 함량 항공운송 제한(EMS) 확인',
    '누액 방지 포장 후 최종 박스 중량 측정',
    '한국 내 재고 및 목적국 반입 가능 여부 최종 확인 (관리자 책임)'
  ];

  var CHECKLISTS = {
    US: [
      'FDA: 화장품은 사전 승인 불필요 — 브랜드의 MoCRA 시설 등록·제품 리스팅 여부 확인',
      '자외선차단제는 미국에서 OTC 의약품 — FDA monograph 적합 성분·Drug Facts 라벨 확인',
      '알코올·인화성 성분 항공운송 규정 확인',
      '미국 관세: de minimis USD 800 — 관세·수입세 고객 안내',
      '제품별 영문 INCI 라벨 및 경고문 확인'
    ],
    CA: [
      'Health Canada Cosmetic Notification Form(CNF) — 수입자 책임, 판매 후 10일 이내 신고',
      '영어·프랑스어 이중 라벨 요건 준비',
      '효능 표현이 화장품 범위 내인지 확인(의약품 주장 금지)',
      '캐나다 관세·세금 고객 안내',
      'Canada Post 취급 수수료 고객 안내'
    ],
    AU: [
      'AICIS: 수입 화장품 규정 및 성분 리스팅 여부 확인',
      'TGA: SPF 표시 1차 자외선차단제는 의약품(therapeutic goods) — 공급 가능 여부 확인',
      'GST 10% · AUD 1,000 면세 기준 고객 안내',
      '바이오보안성 신고 및 액체류 신고 요건 확인'
    ],
    IN: [
      'CDSCO 수입 화장품 등록(Registration Certificate) 및 수입 허가 확인',
      'Drugs & Cosmetics Act 라벨 요건 확인',
      '인도 금지·제한 성분 확인(예: 헥사클로로펜, 수은 화합물)',
      '인도 관세·IGST 고객 안내',
      'INR 결제 환율 및 항공 화물 액체류 확인'
    ],
    ID: [
      'BPOM Notifikasi Kosmetik — 인도네시아 수입자 또는 지정 법인을 통한 등록 확인',
      'BPJPH 할랄 인증 상태 확인(할랄 표시 규정)',
      '알코올 함량 제한·사용 금지 성분 확인',
      '수입 승인(PI/LS) 및 관세·PPN 면세 한도 고객 안내',
      '인도네시아어 라벨 표시 요건 확인'
    ],
    SA: [
      'SFDA 화장품 통지(e-Cosma) 및 사우디 현지 대리인 확인',
      '무알코올·할랄 요건 확인 — 알코올 및 돼지 유래 성분 불가',
      '아랍어 라벨 표시 요건 확인',
      '사우디 관세·부가세(VAT) 고객 안내',
      '항공운송 제한 및 SASO 적합성 확인'
    ],
    AE: [
      'UAE MOHAP / Montaji(두바이) 화장품 등록 확인',
      '아랍어·영어 라벨 요건 확인',
      'GCC 알코올 함량 기준·할랄 요건 확인',
      'UAE 관세 5% · VAT 고객 안내',
      '자유무역지대 외 직접 수입 시 유통 등록 필요 여부 확인'
    ],
    QA: [
      '카타르 보건부(MOPH) 화장품 등록 및 라벨 기준 확인',
      '아랍어 라벨 요건 확인',
      '알코올·할랄 규정 확인',
      '카타르 관세 5% · 통관 서류 확인',
      '현지 대리인 및 배송 지연 가능성 확인'
    ],
    EU: [
      'EU: CPNP 통지 완료 및 EU 책임자(Responsible Person) 지정 확인',
      '영국(그레이트브리튼): SCPN(OPSS) 통지 및 UK 책임자 확인 — 북아일랜드는 별도 확인',
      'EU 화장품 규정 1223/2009 금지·제한 성분 확인(예: Vitamin A·레티놀 함량, MIT)',
      'INCI 성분명·PAO 표시 및 판매 국가 언어 필수 라벨 확인',
      'EU IOSS·관세, 영국 VAT 고객 안내 및 DDP/DAP 결정'
    ]
  };

  /* ---------- Customer and owner email templates (English, manually sent) ---------- */
  var EMAIL_TEMPLATES = [
    { id: 'e01', audience: 'Customer', name: 'Skin questionnaire submitted', subject: 'Your BESPOKE SKIN profile has been received \u2014 {{ref}}',
      body: 'Hello {{name}},\n\nThank you for sharing your skin profile with us.\n\nYour reference number is {{ref}}.\nYour information will be personally reviewed so we can prepare a Korean skincare selection based on your concerns, preferences, and budget.\n\nWe will contact you when your personalized selection is ready.\n\nWarmly,\nBESPOKE SKIN' },
    { id: 'e02', audience: 'Customer', name: 'Recommendation completed', subject: 'Your personal skincare selection is being finalised \u2014 {{ref}}',
      body: 'Hello {{name}},\n\nWe have finished preparing your personal Korean skincare selection and are giving it a final review before we send it to you.\n\nYou will receive your private selection link shortly.\n\nWarmly,\nBESPOKE SKIN' },
    { id: 'e03', audience: 'Customer', name: 'Personalized recommendation available', subject: 'Your personal Korean skincare selection is ready \u2014 {{ref}}',
      body: 'Hello {{name}},\n\nYour personal Korean skincare selection is ready.\n\nOpen your private selection page here: {{private_link}}\n\nEvery product was selected for a reason, and you can choose only the products that feel right for your routine.\n\nWarmly,\nBESPOKE SKIN' },
    { id: 'e04', audience: 'Customer', name: 'Customer order placed', subject: 'We have received your order request \u2014 {{order_no}}',
      body: 'Hello {{name}},\n\nThank you \u2014 we have received your order request ({{order_no}}) for {{ref}}.\n\nWe are confirming the final packaged weight and the shipping cost for {{country}}. Once confirmed, we will send your PayPal invoice to this email address.\n\nYour order is confirmed only after PayPal verifies the payment.\n\nWarmly,\nBESPOKE SKIN' },
    { id: 'e05', audience: 'Customer', name: 'Payment completed', subject: 'Your payment has been confirmed \u2014 {{order_no}}',
      body: 'Hello {{name}},\n\nThank you. PayPal has confirmed your payment for order {{order_no}}.\n\nWe will now purchase your selected products in South Korea and begin preparing your shipment.\n\nWarmly,\nBESPOKE SKIN' },
    { id: 'e06', audience: 'Customer', name: 'Order preparation started', subject: 'We are preparing your order \u2014 {{order_no}}',
      body: 'Hello {{name}},\n\nYour selected products have been purchased in South Korea and we are preparing your parcel with protective packaging for the journey to {{country}}.\n\nWarmly,\nBESPOKE SKIN' },
    { id: 'e07', audience: 'Customer', name: 'Order shipped', subject: 'Your order is on its way \u2014 {{order_no}}',
      body: 'Hello {{name}},\n\nYour order {{order_no}} has been shipped from South Korea by {{carrier}}.\n\nYou can follow it with this tracking number: {{tracking}}.\n\nWarmly,\nBESPOKE SKIN' },
    { id: 'e08', audience: 'Customer', name: 'Tracking number available', subject: 'Your tracking number is ready \u2014 {{order_no}}',
      body: 'Hello {{name}},\n\nYour tracking number for order {{order_no}} is now available: {{tracking}} ({{carrier}}).\n\nWarmly,\nBESPOKE SKIN' },
    { id: 'e09', audience: 'Customer', name: 'Order delivered', subject: 'Your order has been delivered \u2014 {{order_no}}',
      body: 'Hello {{name}},\n\nOur delivery information shows that order {{order_no}} has been delivered.\n\nWe hope each product earns its place in your routine. If you would like help adjusting how you use them, simply reply to this email.\n\nWarmly,\nBESPOKE SKIN' },
    { id: 'e10', audience: 'Owner', name: 'New questionnaire submitted (owner notification)', subject: '[BESPOKE SKIN] New skin profile \u2014 {{ref}}',
      body: 'A new skin profile has been submitted.\n\nReference: {{ref}}\nName: {{name}}\nEmail: {{email}}\nCountry: {{country}}\nMain concern: {{concern}}\nBudget: {{budget}}\n\nOpen the Admin tab to review it.' },
    { id: 'e11', audience: 'Owner', name: 'New payment completed (owner notification)', subject: '[BESPOKE SKIN] Payment confirmed \u2014 {{order_no}}',
      body: 'PayPal has confirmed payment for order {{order_no}} ({{ref}}).\n\nPlease purchase the selected products in Korea and begin preparing the shipment.' }
  ];

  var DEFAULT_SETTINGS = {
    reviewTime: 'Most selections are prepared within 2 business days after your skin profile is submitted.',
    packagingAllowanceGrams: 150,
    password: 'bespoke2026',
    paypalBusinessName: 'BESPOKE SKIN',
    shippingRates: {
      US: [24, 34, 43, 51, 62],
      CA: [25, 35, 44, 52, 64],
      AU: [25, 35, 45, 54, 66],
      IN: [19, 26, 32, 38, 46],
      ID: [18, 25, 31, 37, 45],
      SA: [22, 30, 37, 44, 53],
      AE: [22, 30, 37, 44, 53],
      QA: [23, 31, 38, 45, 54],
      EU: [26, 36, 45, 54, 66]
    }
  };

  return {
    COUNTRIES: COUNTRIES, REGIONS: REGIONS, RATES: RATES, SYMBOL: SYMBOL, DECIMALS: DECIMALS,
    WEIGHT_TIERS: WEIGHT_TIERS, STATUSES: STATUSES, CATEGORIES: CATEGORIES,
    STEPS: STEPS, QUESTIONS: QUESTIONS, PHOTO_TEXT: PHOTO_TEXT, PHOTO_SLOTS: PHOTO_SLOTS,
    CONSENTS: CONSENTS, FAQS: FAQS, CATALOG: CATALOG, DEMO: DEMO,
    CHECKLIST_COMMON: CHECKLIST_COMMON, CHECKLISTS: CHECKLISTS,
    EMAIL_TEMPLATES: EMAIL_TEMPLATES, DEFAULT_SETTINGS: DEFAULT_SETTINGS
  };
})();
