// Verified, real-world content captured from the published RD Essentials pages
// (contact details, policies, doorstep installation, warranty registration).
// Where the published source is longer than the captured excerpt we say so explicitly.

export const CONTACT = {
  company: 'Race Dynamics India Pvt Ltd',
  email: 'flashx@racedynamics.com',
  phones: ['+91 7349279292', '+91 9916229292'],
  addressLines: [
    'Race Dynamics India Pvt Ltd',
    'C5, C.S. Towers, 1st C Main Rd, Jakkasandra,',
    '1st Block Koramangala, Koramangala,',
    'Bengaluru, Karnataka 560034',
  ],
  city: 'Bengaluru, India',
};

export const POLICIES = {
  shipping: {
    slug: 'shipping',
    label: 'Shipping Policy',
    eyebrow: 'Policies',
    intro: 'How RD Essentials orders are dispatched and delivered.',
    sections: [
      {
        heading: 'Dispatch & Delivery',
        list: [
          'Ships within 1–3 working days.',
          'Ships via DTDC / Bluedart or any delivery partner based on Pincode availability.',
          'The product will be delivered within 3 to 4 working days once picked up by the courier partner.',
          'Delivery time may vary depending on zip code.',
        ],
      },
    ],
  },
  returns: {
    slug: 'returns',
    label: 'Returns & Refunds',
    eyebrow: 'Policies',
    intro: '5 Days Return Policy.',
    sections: [
      {
        heading: 'Returns & Refunds',
        list: [
          '5 Days Return Policy.',
          'Refund will be processed once the product is returned to us and inspected.',
          'Customer pays for shipping.',
          'All packaging and tags should be intact.',
          'Partial or no refund for damaged goods.',
          'Post approval, we will process the refund within 2 business days and it will be credited to the original payment method within 3 to 4 working days.',
          'In case of replacements, the replaced product will be delivered within 5 to 10 working days.',
        ],
      },
      {
        heading: 'Merchandise',
        body: ['Please note: no exchange and no refund on our merch.'],
      },
    ],
  },
  privacy: {
    slug: 'privacy',
    label: 'Privacy Policy',
    eyebrow: 'Policies',
    updated: 'Last updated: April 21, 2025',
    intro: 'This Privacy Policy describes how Race Dynamics Essentials (the "Site", "we", "us", or "our") collects, uses, and discloses your personal information when you visit, use our services, or make a purchase from rdessentials.com (the "Site") or otherwise communicate with us regarding the Site (collectively, the "Services"). For purposes of this Privacy Policy, "you" and "your" means you as the user of the Services, whether you are a customer, website visitor, or another individual whose information we have collected pursuant to this Privacy Policy. Please read this Privacy Policy carefully.',
    sections: [
      {
        heading: 'Changes to This Privacy Policy',
        body: ['We may update this Privacy Policy from time to time, including to reflect changes to our practices or for other operational, legal, or regulatory reasons. We will post the revised Privacy Policy on the Site, update the "Last updated" date and take any other steps required by applicable law.'],
      },
      {
        heading: 'How We Collect and Use Your Personal Information',
        body: ['To provide the Services, we collect and have collected over the past 12 months personal information about you from a variety of sources, as set out below. The information that we collect and use varies depending on how you interact with us.', 'In addition to the specific uses set out below, we may use information we collect about you to communicate with you, provide or improve the Services, comply with any applicable legal obligations, enforce any applicable terms of service, and to protect or defend the Services, our rights, and the rights of our users or others.'],
      },
      {
        heading: 'What Personal Information We Collect',
        body: ['The types of personal information we obtain about you depend on how you interact with our Site and use our Services. When we use the term "personal information", we are referring to information that identifies, relates to, describes or can be associated with you. The following sections describe the categories and specific types of personal information we collect.'],
      },
      {
        heading: 'Information We Collect Directly from You',
        body: ['Information that you directly submit to us through our Services may include:'],
        list: [
          'Contact details including your name, address, phone number, and email.',
          'Order information including your name, billing address, shipping address, payment confirmation, email address, and phone number.',
          'Account information including your username, password, security questions and other information used for account security purposes.',
          'Customer support information including the information you choose to include in communications with us.',
        ],
      },
    ],
    note: 'Approval prototype: this page shows an excerpt of the published RD Essentials privacy policy. The complete policy is published at rdessentials.com.',
  },
  terms: {
    slug: 'terms',
    label: 'Terms & Conditions',
    eyebrow: 'Policies',
    intro: 'Terms of service for rdessentials.com.',
    sections: [
      {
        heading: '1. Terms',
        body: ['By accessing this Website, accessible from www.rdessentials.com, you are agreeing to be bound by these Website Terms and Conditions of Use and agree that you are responsible for the agreement with any applicable local laws. If you disagree with any of these terms, you are prohibited from accessing this site. The materials contained in this Website are protected by copyright and trade mark law.'],
      },
      {
        heading: '2. Disclaimer',
        body: ['All the materials on www.rdessentials.com Website are provided "as is". RDessentials makes no warranties, may it be expressed or implied, therefore negates all other warranties. Furthermore, RDessentials does not make any representations concerning the accuracy or reliability of the use of the materials on its Website or otherwise relating to such materials or any sites linked to this Website.'],
      },
      {
        heading: '3. Limitations',
        body: ['RDessentials or its suppliers will not be held accountable for any damages that will arise with the use or inability to use the materials on www.rdessentials.com Website, even if RDessentials or an authorized representative of this Website has been notified, orally or written, of the possibility of such damage. Some jurisdiction does not allow limitations on implied warranties or limitations of liability for incidental damages, these limitations may not apply to you.'],
      },
      {
        heading: '4. Revisions and Errata',
        body: ['The materials appearing on RDessentials Website may include technical, typographical, or photographic errors. RDessentials will not promise that any of the materials in this Website are accurate, complete, or current. RDessentials may change the materials contained on its Website at any time without notice. RDessentials does not make any commitment to update the materials.'],
      },
      {
        heading: '5. Links',
        body: ['RDessentials has not reviewed all of the sites linked to its Website and is not responsible for the contents of any such linked site. The presence of any link does not imply endorsement by RDessentials of the site. The use of any linked website is at the user’s own risk.'],
      },
      {
        heading: '6. Site Terms of Use Modifications',
        body: ['RDessentials may revise these Terms of Use for its Website at any time without prior notice. By using this Website, you are agreeing to be bound by the current version of these Terms and Conditions of Use.'],
      },
      {
        heading: '7. Governing Law',
        body: ['Any claim related to RDessentials Website shall be governed by the laws of India and its courts without regards to its conflict of law provisions.'],
      },
    ],
  },
};

export const POLICY_ORDER = ['shipping', 'returns', 'privacy', 'terms'];

export const POLICY_ALIASES = {
  shipping: 'shipping',
  returns: 'returns',
  refund: 'returns',
  'refund-policy': 'returns',
  privacy: 'privacy',
  terms: 'terms',
  'terms-of-service': 'terms',
};

export const INSTALLATION = {
  title: 'Doorstep Installation',
  intro: 'We are excited to offer Doorstep installation for all our products. Simply fill out the form below, and our team will get in touch with you shortly to schedule your door step installation.',
  charges: [
    { label: 'Fixed Installation Charges', value: 'Rs 999' },
    { label: '1-20 Km', value: 'Rs 299' },
    { label: '21-40 Km', value: 'Rs 599' },
  ],
  notes: ['Doorstep installation is available in Bengaluru only.', 'Installation charges applicable.'],
  availability: 'Monday to Saturday, excluding public holidays. Preferred time between 10 AM to 6 PM.',
  products: ['PowerTRONIC V4', 'FuelX Autotune', 'DieselTRONIC Add-ons', 'FlashX', 'DP Brake Pads'],
};

export const WARRANTY_REGISTRATION = {
  title: 'Warranty Registration',
  intro: 'Get 2 additional years of warranty — register your FlashX here.',
  purchaseSources: ['Please select', 'Amazon', 'Retailer', 'RDessentials.com', 'Other'],
  warrantyByFamily: {
    flashx: '3-year warranty (as listed on FlashX product information). Register your FlashX here for 2 years additional warranty.',
    'the-switch': '12 months warranty.',
    'the-harness': '18 months limited warranty on manufacturing defects.',
    'dp-brake-pads': 'Warranty details are not listed on this product page. Contact support for assistance.',
    'idle-control-valve': 'Warranty details are not listed on this product page. Contact support for assistance.',
    'fuelx-powertronic': 'Warranty details are not listed on this product page. Contact support for assistance.',
    merchandise: 'Merchandise: no exchange and no refund on merch.',
  },
};

// FAQs built from verified product text and published policies only.
export const FAQ_GROUPS = [
  {
    title: 'Orders, Shipping & Returns',
    items: [
      { q: 'How long does dispatch take?', a: 'Orders ship within 1–3 working days. Orders are shipped via DTDC / Bluedart or any delivery partner based on Pincode availability.' },
      { q: 'When will my order be delivered?', a: 'The product will be delivered within 3 to 4 working days once picked up by the courier partner. Delivery time may vary depending on zip code.' },
      { q: 'What is the return policy?', a: 'A 5 Days Return Policy applies. Refund will be processed once the product is returned to us and inspected. Customer pays for shipping, and all packaging and tags should be intact. Partial or no refund for damaged goods.' },
      { q: 'When will I receive my refund?', a: 'Post approval, we process the refund within 2 business days and it will be credited to the original payment method within 3 to 4 working days. In case of replacements, the replaced product will be delivered within 5 to 10 working days.' },
      { q: 'Can I return merchandise?', a: 'No exchange and no refund on merch.' },
    ],
  },
  {
    title: 'Warranty',
    items: [
      { q: 'What warranty does FlashX carry?', a: 'FlashX comes with a 3-year hassle-free warranty as listed on the product information, and you can register your FlashX for 2 years additional warranty.' },
      { q: 'What warranty does The Harness carry?', a: 'The Harness carries an 18 months limited warranty on manufacturing defects.' },
      { q: 'What warranty does The Switch carry?', a: 'The Switch is covered by a 12 months warranty.' },
    ],
  },
  {
    title: 'Installation & Fitment',
    items: [
      { q: 'Is FlashX plug and play?', a: 'Yes. FlashX plugs into the stock socket of your motorcycle — no cutting or splicing of wires. It is compatible with motorcycles having indicators with LEDs or regular bulbs.' },
      { q: 'How is The Harness installed?', a: 'The Harness is a universal wiring harness for auxiliary lights with hassle-free installation and no splicing, cutting and joining of the existing OE harness. It is fully plug and play when used with RD Essentials "The Switch".' },
      { q: 'Is The Switch universal?', a: 'The Switch is universally compatible with all auxiliary motorcycle products. It has a Nylon-6 body and automotive grade core wire.' },
      { q: 'Do you offer installation at home?', a: 'Doorstep installation is available in Bengaluru only, Monday to Saturday (excluding public holidays) between 10 AM and 6 PM. Installation charges are applicable: fixed installation charges Rs 999, 1-20 km Rs 299, 21-40 km Rs 599.' },
      { q: 'How do I know which product fits my bike?', a: 'Use Find My Bike to select your motorcycle make, model and year. You will see the RD Essentials products listed for that motorcycle. The Switch and The Harness are universal fits.' },
    ],
  },
  {
    title: 'Products',
    items: [
      { q: 'What does FlashX do?', a: 'FlashX is a plug-and-play hazard flash module that allows you to choose different combinations of blink patterns on your motorcycle. It comes with 60 on-board blinking patterns and is water resistant.' },
      { q: 'What is FuelX?', a: 'FuelX is a state-of-the-art electronic plug-in fuel-injection optimizer for modern engines. It autotunes the engine to its best operational parameters, constantly monitoring, learning and adapting to the engine’s condition, wear and tear, riding style, add-ons and environmental conditions.' },
      { q: 'What is the Manual Idle Control Valve?', a: 'The RD Essentials Manual Idle Control Valve (MICV) by Race Dynamics is a 100% mechanical bypass with a direct-body, tool-free billet adjuster thumb screw. It is available for Hero Xpulse 200 2V, Xpulse 200 4V and Honda CBR 250.' },
    ],
  },
];

// Homepage "Shop by Category" showcase (real product images from the local catalogue).
export const HOME_CATEGORY_TILES = [
  { slug: 'flashx', label: 'FlashX', tagline: 'Hazard flash module', description: 'Plug-and-play hazard flash module with 60 on-board blink patterns and a water-resistant design.', href: '/shop/flashx', imageSlug: 'flashx-for-hero-xpulse-200', variant: 'dark' },
  { slug: 'dp-brake-pads', label: 'DP Brake Pads', tagline: 'Motorcycle brake pads', description: 'Sintered and ceramic brake pads for dependable stopping power, low dust and long life.', href: '/shop/dp-brake-pads', imageSlug: 'dp-brake-pads-for-bmw-r1250gs', variant: 'light' },
  { slug: 'the-switch', label: 'The Switch', tagline: 'Universal handlebar switch', description: 'Universal handlebar switch for auxiliary lights, horn and hazard control.', href: '/shop/the-switch', imageSlug: 'the-switch', imageIndex: 1, variant: 'dark' },
  { slug: 'the-harness', label: 'The Harness', tagline: 'Plug-and-play wiring harness', description: 'Plug-and-play auxiliary light wiring harness — no splicing or cutting.', href: '/shop/the-harness', imageSlug: 'the-harness', variant: 'light' },
  { slug: 'idle-control-valve', label: 'Idle Control Valve', tagline: 'Tool-free billet adjuster', description: 'Manual idle control valve with a direct-body, tool-free billet adjuster thumb screw.', href: '/shop/idle-control-valve', imageSlug: 'manual-idle-control-valve-for-hero-xpulse-200-2v-xpulse-200-4v-honda-cbr-250', imageIndex: 1, variant: 'light' },
  { slug: 'merchandise', label: 'Merchandise', tagline: 'Official RD riding gear', description: 'Official RD Essentials and Race Dynamics merch — tees, caps and riding essentials.', href: '/merchandise', imageSlug: 'race-dynamics-t-shirt-dark-grey', variant: 'light' },
];

// Family-level feature strip shown on product pages (all claims taken from the real product copy).
export const FAMILY_FEATURES = {
  flashx: [
    { icon: 'bolt', title: '60 Blinking Patterns', text: 'On-board patterns' },
    { icon: 'plug', title: 'Plug & Play Installation', text: 'Plugs into the stock socket' },
    { icon: 'droplet', title: 'Weather Resistant', text: 'Water resistant design' },
    { icon: 'tool', title: 'Compact & Durable', text: 'Integrated with stock switches' },
  ],
  'dp-brake-pads': [
    { icon: 'layers', title: 'Sintered Compound', text: 'OEM replacement compound' },
    { icon: 'shield', title: 'Ceramic Heat Shield', text: 'Reduces heat transfer into fluid' },
    { icon: 'spark', title: 'Low Dust & Noise', text: 'Very low brake dust, no noise' },
    { icon: 'refresh', title: 'Long Life', text: 'Lasting up to 3x the mileage' },
  ],
  'the-switch': [
    { icon: 'grid', title: 'Universal Application', text: 'All auxiliary motorcycle products' },
    { icon: 'shield', title: 'Nylon-6 Body', text: 'Automotive grade core wire' },
    { icon: 'plug', title: 'Plug & Play', text: 'Adjustable dovetail sliding mount' },
    { icon: 'spark', title: 'Glove Friendly', text: 'Built-in LED, 150,000 cycles' },
  ],
  'the-harness': [
    { icon: 'plug', title: 'Plug & Play Installation', text: 'Works with The Switch' },
    { icon: 'layers', title: 'Nylon Braided Sleeve', text: 'Automotive grade wires' },
    { icon: 'droplet', title: 'Water Resistant Connectors', text: 'Rugged universal design' },
    { icon: 'tool', title: 'No Splicing or Cutting', text: 'Includes fuses and relays' },
  ],
  'idle-control-valve': [
    { icon: 'sliders', title: 'Direct Billet Adjuster', text: 'Tool-free thumb screw' },
    { icon: 'layers', title: 'Billet Aluminium', text: 'Aircraft-grade construction' },
    { icon: 'refresh', title: '100% Mechanical Bypass', text: 'No internal solenoids or wiring' },
    { icon: 'shield', title: 'Vibration-Proof', text: 'Built for race conditions' },
  ],
  'fuelx-powertronic': [
    { icon: 'bolt', title: 'Plug-In Fuel Optimizer', text: 'Autotunes to engine condition' },
    { icon: 'spark', title: 'Up to 25% More Horsepower*', text: 'In-house dyno tests' },
    { icon: 'grid', title: '10 Switchable Maps', text: 'Autotune maps as per requirement' },
    { icon: 'droplet', title: 'Water & Heat Resistant', text: 'Shock proof design' },
  ],
  merchandise: [
    { icon: 'check', title: 'Authentic RD Essentials Merch', text: 'Caps, T-shirts, balaclava & more' },
    { icon: 'layers', title: 'Comfort First', text: 'Breathable, comfortable fabrics' },
    { icon: 'spark', title: 'Rider Style', text: 'For everyday riding' },
    { icon: 'info', title: 'No Exchange or Refund', text: 'On merchandise orders' },
  ],
};
