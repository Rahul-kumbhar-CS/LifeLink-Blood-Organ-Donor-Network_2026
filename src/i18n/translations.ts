import type { Language } from '../types/lifelink';

export const TRANSLATIONS: Record<
  Language,
  {
    nav: {
      home: string;
      findBlood: string;
      becomeDonor: string;
      organDonation: string;
      emergency: string;
      hospitalPortal: string;
      about: string;
      contact: string;
      signIn: string;
      dashboard: string;
      admin: string;
    };
    hero: {
      locationContext: string;
      title: string;
      subtitle: string;
      findDonorCta: string;
      registerDonorCta: string;
      emergencyLink: string;
    };
    stats: {
      title: string;
      subtitle: string;
      registeredDonors: string;
      activeDonors: string;
      bloodRequests: string;
      successfulConnections: string;
      unconfiguredNote: string;
    };
    howItWorks: {
      title: string;
      subtitle: string;
      steps: { num: string; title: string; desc: string }[];
    };
    bloodGroups: {
      title: string;
      subtitle: string;
      medicalNotice: string;
      availableLabel: string;
    };
    organSpotlight: {
      title: string;
      subtitle: string;
      cta: string;
      nottoCta: string;
      disclaimer: string;
    };
    eligibility: {
      title: string;
      subtitle: string;
      items: { title: string; detail: string }[];
    };
    faq: {
      title: string;
      items: { q: string; a: string }[];
    };
    footer: {
      tagline: string;
      medicalNotice: string;
      quickLinks: string;
      legal: string;
      privacy: string;
      terms: string;
      officialResources: string;
    };
  }
> = {
  en: {
    nav: {
      home: 'Home',
      findBlood: 'Find Blood',
      becomeDonor: 'Become a Donor',
      organDonation: 'Organ Donation',
      emergency: 'Emergency',
      hospitalPortal: 'Hospital Portal',
      about: 'About Us',
      contact: 'Contact',
      signIn: 'Sign In',
      dashboard: 'Dashboard',
      admin: 'Admin',
    },
    hero: {
      locationContext: 'Gram Panchayat & Rural Community Network · Karnataka & India',
      title: 'Every Second Counts. Every Donor Matters.',
      subtitle:
        'Connecting Donors. Supporting Lives. LifeLink helps villages, Gram Panchayats, and towns connect with verified volunteer blood donors nearby and guides citizens toward official organ donation awareness.',
      findDonorCta: 'Find Blood',
      registerDonorCta: 'Become a Donor',
      emergencyLink: 'Post Emergency Blood Request',
    },
    stats: {
      title: 'Live Network Activity',
      subtitle: 'Real-time counts directly from the LifeLink community database.',
      registeredDonors: 'Verified Registered Donors',
      activeDonors: 'Currently Available Donors',
      bloodRequests: 'Total Blood Requests',
      successfulConnections: 'Successful Connections',
      unconfiguredNote: 'Live statistics appear automatically once your Supabase project is connected.',
    },
    howItWorks: {
      title: 'How LifeLink Works',
      subtitle: 'Built to be simple, private, and reliable for every citizen and Gram Panchayat volunteer.',
      steps: [
        {
          num: '01.',
          title: 'Register With Consent',
          desc: 'Voluntary donors create an account, enter their blood group and village/district, and control whether their phone or WhatsApp may be shared.',
        },
        {
          num: '02.',
          title: 'Administrator Verification',
          desc: 'Authorized community administrators review donor registrations before profiles appear in public search listings.',
        },
        {
          num: '03.',
          title: 'Search & Request Contact',
          desc: 'Families filter by blood group and taluk/village. Phone numbers remain hidden until the donor explicitly approves a contact request.',
        },
        {
          num: '04.',
          title: 'Confirm at a Licensed Blood Bank',
          desc: 'Final blood compatibility testing, cross-matching, and safe collection are always performed by qualified medical staff at a licensed blood bank.',
        },
      ],
    },
    bloodGroups: {
      title: 'Blood Group Directory Overview',
      subtitle: 'Live approved donor counts by blood group across registered communities.',
      medicalNotice:
        'Important: Blood group and location serve only as preliminary search filters. Final compatibility and donor eligibility must be confirmed by qualified medical professionals at a licensed blood bank.',
      availableLabel: 'approved donors',
    },
    organSpotlight: {
      title: 'Organ Donation Awareness & Official NOTTO Guidance',
      subtitle:
        'One organ and tissue pledge can bring renewed hope to multiple patients. Learn the facts, clear common myths, and register directly with the Government of India National Organ & Tissue Transplant Organisation (NOTTO).',
      cta: 'Explore Organ Awareness',
      nottoCta: 'Visit Official NOTTO Portal',
      disclaimer:
        'LifeLink provides education and awareness only. We do not match organ donors to patients, allocate organs, or assess transplant eligibility.',
    },
    eligibility: {
      title: 'General Blood Donation Eligibility Guide',
      subtitle: 'Standard guidelines in India (final medical screening is always conducted at the blood bank).',
      items: [
        { title: 'Age Requirement', detail: 'Healthy adults aged 18 to 65 years.' },
        { title: 'Body Weight', detail: 'Minimum 45 kg as per standard Indian guidelines.' },
        { title: 'Hemoglobin & Vitals', detail: 'Hemoglobin at least 12.5 g/dL with normal blood pressure and pulse.' },
        { title: 'Donation Interval', detail: 'Minimum 3 months (90 days) between whole blood donations for men, 4 months for women.' },
      ],
    },
    faq: {
      title: 'Frequently Asked Questions',
      items: [
        {
          q: 'Is my mobile number visible to everyone on LifeLink?',
          a: 'No. Your mobile number is never shown in public search results. Families send a contact request, and your phone or WhatsApp link is shared only after your explicit approval.',
        },
        {
          q: 'Does LifeLink replace a blood bank or hospital?',
          a: 'No. LifeLink is strictly a community connection and awareness platform. All blood testing, cross-matching, storage, and transfusion must occur through licensed hospitals and authorized blood banks.',
        },
        {
          q: 'How can I register as an organ donor?',
          a: 'You can read our awareness guide and record voluntary interest on LifeLink, then complete official registration directly on the Government of India NOTTO portal (notto.mohfw.gov.in).',
        },
        {
          q: 'How can our Gram Panchayat join LifeLink?',
          a: 'Local coordinators can contact us via the Contact Us page to onboard village volunteers and verify community donor registrations.',
        },
      ],
    },
    footer: {
      tagline: 'Connecting Donors. Supporting Lives.',
      medicalNotice:
        'Medical & Legal Notice: LifeLink is a community connection and awareness platform, not a medical service, hospital, or licensed blood bank. Always consult qualified medical professionals and authorized blood banks.',
      quickLinks: 'Platform',
      legal: 'Governance & Legal',
      privacy: 'Privacy Policy',
      terms: 'Terms & Conditions',
      officialResources: 'Official Government Portals',
    },
  },
  kn: {
    nav: {
      home: 'ಮುಖಪುಟ',
      findBlood: 'ರಕ್ತ ಹುಡುಕಿ',
      becomeDonor: 'ದಾನಿಯಾಗಿ',
      organDonation: 'ಅಂಗಾಂಗ ದಾನ',
      emergency: 'ತುರ್ತು ವಿನಂತಿ',
      hospitalPortal: 'ಆಸ್ಪತ್ರೆ ಪೋರ್ಟಲ್',
      about: 'ನಮ್ಮ ಬಗ್ಗೆ',
      contact: 'ಸಂಪರ್ಕಿಸಿ',
      signIn: 'ಲಾಗಿನ್',
      dashboard: 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
      admin: 'ನಿರ್ವಾಹಕರು',
    },
    hero: {
      locationContext: 'ಗ್ರಾಮ ಪಂಚಾಯಿತಿ ಮತ್ತು ಗ್ರಾಮೀಣ ಸಮುದಾಯ ಜಾಲ · ಕರ್ನಾಟಕ ಮತ್ತು ಭಾರತ',
      title: 'ಒಂದು ಹನಿ ರಕ್ತ ಒಂದು ಜೀವವನ್ನು ಉಳಿಸಬಲ್ಲದು.',
      subtitle:
        'ದಾನಿಗಳನ್ನು ಸಂಪರ್ಕಿಸುವುದು. ಜೀವಗಳಿಗೆ ಆಸರೆಯಾಗುವುದು. ಲೈಫ್‌ಲಿಂಕ್ ಹಳ್ಳಿಗಳು, ಗ್ರಾಮ ಪಂಚಾಯಿತಿಗಳು ಮತ್ತು ಪಟ್ಟಣಗಳ ನಾಗರಿಕರನ್ನು ಹತ್ತಿರದ ಸ್ವಯಂಪ್ರೇರಿತ ರಕ್ತದಾನಿಗಳೊಂದಿಗೆ ಸಂಪರ್ಕಿಸುತ್ತದೆ ಮತ್ತು ಅಧಿಕೃತ ಅಂಗಾಂಗ ದಾನ ಜಾಗೃತಿಗೆ ಮಾರ್ಗದರ್ಶನ ನೀಡುತ್ತದೆ.',
      findDonorCta: 'ರಕ್ತದಾನಿಯನ್ನು ಹುಡುಕಿ',
      registerDonorCta: 'ದಾನಿಯಾಗಿ ನೋಂದಾಯಿಸಿ',
      emergencyLink: 'ತುರ್ತು ರಕ್ತದ ವಿನಂತಿ ಸಲ್ಲಿಸಿ',
    },
    stats: {
      title: 'ನೈಜ ಸಮಯದ ಜಾಲದ ಮಾಹಿತಿ',
      subtitle: 'ಲೈಫ್‌ಲಿಂಕ್ ಸಮುದಾಯ ಡೇಟಾಬೇಸ್‌ನಿಂದ ನೇರ ಅಂಕಿಅಂಶಗಳು.',
      registeredDonors: 'ಪರಿಶೀಲಿಸಿದ ನೋಂದಾಯಿತ ದಾನಿಗಳು',
      activeDonors: 'ಪ್ರಸ್ತುತ ಲಭ್ಯವಿರುವ ದಾನಿಗಳು',
      bloodRequests: 'ಒಟ್ಟು ರಕ್ತದ ವಿನಂತಿಗಳು',
      successfulConnections: 'ಯಶಸ್ವಿ ಸಂಪರ್ಕಗಳು',
      unconfiguredNote: 'ನಿಮ್ಮ ಸುಪಾಬೇಸ್ ಯೋಜನೆಯನ್ನು ಸಂಪರ್ಕಿಸಿದ ನಂತರ ನೈಜ ಅಂಕಿಅಂಶಗಳು ಇಲ್ಲಿ ಕಾಣಿಸುತ್ತವೆ.',
    },
    howItWorks: {
      title: 'ಲೈಫ್‌ಲಿಂಕ್ ಹೇಗೆ ಕಾರ್ಯನಿರ್ವಹಿಸುತ್ತದೆ',
      subtitle: 'ಪ್ರತಿ ನಾಗರಿಕರಿಗೂ ಮತ್ತು ಗ್ರಾಮ ಪಂಚಾಯಿತಿ ಸ್ವಯಂಸೇವಕರಿಗೂ ಸುಲಭ, ಸುರಕ್ಷಿತ ಮತ್ತು ವಿಶ್ವಾಸಾರ್ಹ.',
      steps: [
        {
          num: '01.',
          title: 'ಸಮ್ಮತಿಯೊಂದಿಗೆ ನೋಂದಣಿ',
          desc: 'ಸ್ವಯಂಪ್ರೇರಿತ ದಾನಿಗಳು ಖಾತೆ ತೆರೆದು ತಮ್ಮ ರಕ್ತದ ಗುಂಪು, ಗ್ರಾಮ/ಜಿಲ್ಲೆಯನ್ನು ದಾಖಲಿಸುತ್ತಾರೆ ಮತ್ತು ಫೋನ್ ಹಂಚಿಕೆ ನಿಯಂತ್ರಿಸುತ್ತಾರೆ.',
        },
        {
          num: '02.',
          title: 'ನಿರ್ವಾಹಕರ ಪರಿಶೀಲನೆ',
          desc: 'ಸಾರ್ವಜನಿಕ ಹುಡುಕಾಟದಲ್ಲಿ ಕಾಣಿಸುವ ಮೊದಲು ಅಧಿಕೃತ ಸಮುದಾಯ ನಿರ್ವಾಹಕರು ದಾನಿಗಳ ವಿವರಗಳನ್ನು ಪರಿಶೀಲಿಸುತ್ತಾರೆ.',
        },
        {
          num: '03.',
          title: 'ಹುಡುಕಾಟ ಮತ್ತು ಸಂಪರ್ಕ ವಿನಂತಿ',
          desc: 'ಕುಟುಂಬಗಳು ರಕ್ತದ ಗುಂಪು ಮತ್ತು ತಾಲೂಕು/ಗ್ರಾಮದ ಪ್ರಕಾರ ಹುಡುಕುತ್ತವೆ. ದಾನಿ ಅನುಮೋದಿಸುವವರೆಗೆ ಫೋನ್ ಸಂಖ್ಯೆ ಗೌಪ್ಯವಾಗಿರುತ್ತದೆ.',
        },
        {
          num: '04.',
          title: 'ಪರವಾನಗಿ ಪಡೆದ ರಕ್ತನಿಧಿಯಲ್ಲಿ ದೃಢೀಕರಣ',
          desc: 'ಅಂತಿಮ ರಕ್ತ ಪರೀಕ್ಷೆ, ಹೊಂದಾಣಿಕೆ ಮತ್ತು ಸುರಕ್ಷಿತ ರಕ್ತ ಸಂಗ್ರಹಣೆಯನ್ನು ಯಾವಾಗಲೂ ಅಧಿಕೃತ ರಕ್ತನಿಧಿ ತಜ್ಞರೇ ನಡೆಸುತ್ತಾರೆ.',
        },
      ],
    },
    bloodGroups: {
      title: 'ರಕ್ತದ ಗುಂಪುಗಳ ಲಭ್ಯತೆ',
      subtitle: 'ನೋಂದಾಯಿತ ಸಮುದಾಯಗಳಲ್ಲಿ ಅನುಮೋದಿತ ದಾನಿಗಳ ನೈಜ ಸಂಖ್ಯೆ.',
      medicalNotice:
        'ಮುಖ್ಯ ಸೂಚನೆ: ರಕ್ತದ ಗುಂಪು ಮತ್ತು ಸ್ಥಳವು ಕೇವಲ ಪ್ರಾಥಮಿಕ ಹುಡುಕಾಟಕ್ಕೆ ಮಾತ್ರ. ಅಂತಿಮ ವೈದ್ಯಕೀಯ ಅರ್ಹತೆಯನ್ನು ಪರವಾನಗಿ ಪಡೆದ ರಕ್ತನಿಧಿಯಲ್ಲಿ ವೈದ್ಯರು ದೃಢೀಕರಿಸಬೇಕು.',
      availableLabel: 'ಅನುಮೋದಿತ ದಾನಿಗಳು',
    },
    organSpotlight: {
      title: 'ಅಂಗಾಂಗ ದಾನ ಜಾಗೃತಿ ಮತ್ತು ಅಧಿಕೃತ NOTTO ಮಾರ್ಗದರ್ಶನ',
      subtitle:
        'ಒಂದು ಅಂಗಾಂಗ ದಾನ ಪ್ರತಿಜ್ಞೆ ಹಲವು ರೋಗಿಗಳಿಗೆ ಹೊಸ ಬದುಕು ನೀಡಬಲ್ಲದು. ಸತ್ಯಾಂಶಗಳನ್ನು ತಿಳಿದು, ಭಾರತ ಸರ್ಕಾರದ ಅಧಿಕೃತ NOTTO ಪೋರ್ಟಲ್ ಮೂಲಕ ನೋಂದಾಯಿಸಿ.',
      cta: 'ಅಂಗಾಂಗ ಜಾಗೃತಿ ಓದಿ',
      nottoCta: 'ಅಧಿಕೃತ NOTTO ಪೋರ್ಟಲ್‌ಗೆ ಭೇಟಿ ನೀಡಿ',
      disclaimer:
        'ಲೈಫ್‌ಲಿಂಕ್ ಕೇವಲ ಶಿಕ್ಷಣ ಮತ್ತು ಜಾಗೃತಿಗಾಗಿ ಮಾತ್ರ. ನಾವು ಅಂಗಾಂಗ ಹಂಚಿಕೆ ಅಥವಾ ದಾನಿ-ರೋಗಿ ಹೊಂದಾಣಿಕೆ ಮಾಡುವುದಿಲ್ಲ.',
    },
    eligibility: {
      title: 'ಸಾಮಾನ್ಯ ರಕ್ತದಾನ ಅರ್ಹತಾ ಮಾರ್ಗಸೂಚಿ',
      subtitle: 'ಭಾರತದ ಸಾಮಾನ್ಯ ಮಾನದಂಡಗಳು (ಅಂತಿಮ ಪರೀಕ್ಷೆಯನ್ನು ರಕ್ತನಿಧಿಯಲ್ಲಿ ಮಾಡಲಾಗುತ್ತದೆ).',
      items: [
        { title: 'ವಯಸ್ಸು', detail: '18 ರಿಂದ 65 ವರ್ಷದೊಳಗಿನ ಆರೋಗ್ಯವಂತ ವಯಸ್ಕರು.' },
        { title: 'ತೂಕ', detail: 'ಕನಿಷ್ಠ 45 ಕೆಜಿ ದೇಹದ ತೂಕ.' },
        { title: 'ಹಿಮೋಗ್ಲೋಬಿನ್', detail: 'ಕನಿಷ್ಠ 12.5 g/dL ಹಿಮೋಗ್ಲೋಬಿನ್ ಮತ್ತು ಸಾಮಾನ್ಯ ರಕ್ತದೊತ್ತಡ.' },
        { title: 'ದಾನದ ಅಂತರ', detail: 'ಪುರುಷರಿಗೆ 3 ತಿಂಗಳು (90 ದಿನಗಳು), ಮಹಿಳೆಯರಿಗೆ 4 ತಿಂಗಳ ಅಂತರ.' },
      ],
    },
    faq: {
      title: 'ಪದೇ ಪದೇ ಕೇಳಲಾಗುವ ಪ್ರಶ್ನೆಗಳು',
      items: [
        {
          q: 'ನನ್ನ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ ಸಾರ್ವಜನಿಕವಾಗಿ ಕಾಣಿಸುತ್ತದೆಯೇ?',
          a: 'ಇಲ್ಲ. ಸಾರ್ವಜನಿಕ ಹುಡುಕಾಟದಲ್ಲಿ ನಿಮ್ಮ ಫೋನ್ ಸಂಖ್ಯೆ ಎಂದಿಗೂ ಕಾಣಿಸುವುದಿಲ್ಲ. ನೀವು ಅನುಮೋದಿಸಿದ ನಂತರ ಮಾತ್ರ ವಿನಂತಿದಾರರಿಗೆ ಕಾಣಿಸುತ್ತದೆ.',
        },
        {
          q: 'ಲೈಫ್‌ಲಿಂಕ್ ರಕ್ತನಿಧಿ ಅಥವಾ ಆಸ್ಪತ್ರೆಗೆ ಪರ್ಯಾಯವೇ?',
          a: 'ಇಲ್ಲ. ಇದು ಸಮುದಾಯ ಸಂಪರ್ಕ ಮತ್ತು ಜಾಗೃತಿ ವೇದಿಕೆ ಮಾತ್ರ. ಎಲ್ಲಾ ವೈದ್ಯಕೀಯ ಪರೀಕ್ಷೆಗಳು ಪರವಾನಗಿ ಪಡೆದ ರಕ್ತನಿಧಿಯಲ್ಲಿಯೇ ನಡೆಯಬೇಕು.',
        },
        {
          q: 'ಅಂಗಾಂಗ ದಾನಿಯಾಗಿ ಹೇಗೆ ನೋಂದಾಯಿಸಿಕೊಳ್ಳುವುದು?',
          a: 'ನಮ್ಮ ಜಾಗೃತಿ ಪುಟವನ್ನು ಓದಿ, ನಂತರ ಭಾರತ ಸರ್ಕಾರದ ಅಧಿಕೃತ NOTTO ವೆಬ್‌ಸೈಟ್ (notto.mohfw.gov.in) ಮೂಲಕ ನೋಂದಾಯಿಸಿ.',
        },
        {
          q: 'ನಮ್ಮ ಗ್ರಾಮ ಪಂಚಾಯಿತಿ ಹೇಗೆ ಸೇರಬಹುದು?',
          a: 'ಸಂಪರ್ಕಿಸಿ ಪುಟದ ಮೂಲಕ ನಮ್ಮ ಸಮುದಾಯ ತಂಡಕ್ಕೆ ಸಂದೇಶ ಕಳುಹಿಸಿ ಗ್ರಾಮದ ಸ್ವಯಂಸೇವಕರನ್ನು ಸೇರಿಸಬಹುದು.',
        },
      ],
    },
    footer: {
      tagline: 'ದಾನಿಗಳನ್ನು ಸಂಪರ್ಕಿಸುವುದು. ಜೀವಗಳಿಗೆ ಆಸರೆಯಾಗುವುದು.',
      medicalNotice:
        'ವೈದ್ಯಕೀಯ ಮತ್ತು ಕಾನೂನು ಸೂಚನೆ: ಲೈಫ್‌ಲಿಂಕ್ ಕೇವಲ ಸಮುದಾಯ ಸಂಪರ್ಕ ಮತ್ತು ಜಾಗೃತಿ ವೇದಿಕೆಯಾಗಿದೆ. ತುರ್ತು ಸಂದರ್ಭಗಳಲ್ಲಿ ದಯವಿಟ್ಟು ಹತ್ತಿರದ ಆಸ್ಪತ್ರೆ ಮತ್ತು ಪರವಾನಗಿ ಪಡೆದ ರಕ್ತನಿಧಿಯನ್ನು ಸಂಪರ್ಕಿಸಿ.',
      quickLinks: 'ವೇದಿಕೆ',
      legal: 'ನಿಯಮಗಳು ಮತ್ತು ಗೌಪ್ಯತೆ',
      privacy: 'ಗೌಪ್ಯತಾ ನೀತಿ',
      terms: 'ನಿಯಮಗಳು ಮತ್ತು ಷರತ್ತುಗಳು',
      officialResources: 'ಅಧಿಕೃತ ಸರ್ಕಾರಿ ಪೋರ್ಟಲ್‌ಗಳು',
    },
  },
};
