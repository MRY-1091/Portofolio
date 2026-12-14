/*
  PORTFOLIO_CONFIG
  Every editable value lives here: copy, labels, skills (with logo paths), projects, links and image paths.
  The ASCII engine in js/engine/ never needs to be touched for content changes.

  Projects: add, remove or reorder objects in `projects`. The WORKS page lays them out
  in a grid automatically (3 columns, as many rows as needed).
  iconType options: "unsri" | "controller" | "love"
*/
export const PORTFOLIO_CONFIG = {
  profile: {
    greeting: "I AM",
    name: "YOGI RISKY PRATAMA",
    roles: ["AI & Tech enthusiast", "Designer", "Game Developer"],
    // Portrait with a transparent background. Swap the file or this path to change the HOME image.
    portraitImage: "assets/profile.png",
    // Source of the Universitas Sriwijaya emblem (ABOUT page and "unsri" project icons).
    emblemImage: "assets/unsri.jpg",
    bio: "Yogi Risky Pratama. Developer, Designer, and Game Developer studying D3 Computerized Accounting at Universitas Sriwijaya. Focused on structured software systems, interactive game mechanics, and clean visual interfaces."
  },

  // Skills are grouped by category. Add or remove groups and items freely, the ABOUT page extends downward.
  // Each item: name plus logoSrc, the path of an official brand logo (.svg or .png) shown beside the label.
  // Only genuine official marks belong in assets/logos/. Leave logoSrc as "" to show the plain bracket icon.
  skillGroups: [
    {
      category: "LANGUAGES",
      items: [
        { name: "JavaScript", logoSrc: "assets/logos/javascript.svg" },
        { name: "Java", logoSrc: "assets/logos/java.svg" },
        { name: "C++", logoSrc: "assets/logos/cplusplus.svg" },
        { name: "Python", logoSrc: "assets/logos/python.svg" },
        { name: "Lua / Luau", logoSrc: "assets/logos/luau.svg" },
        { name: "SQL", logoSrc: "assets/logos/Sql_data_base_with_logo.svg" }
      ]
    },
    {
      category: "MACHINE LEARNING & DATA",
      items: [
        { name: "JupyterLab", logoSrc: "assets/logos/jupyterlab.svg" },
        { name: "Scikit-Learn", logoSrc: "assets/logos/scikit-learn.svg" },
        { name: "Pandas & NumPy", logoSrc: "" },
        { name: "K-Means & Random Forest", logoSrc: "" }
      ]
    },
    {
      category: "GAME & DESIGN",
      items: [
        { name: "Godot Engine", logoSrc: "assets/logos/godot.svg" },
        { name: "Roblox Studio", logoSrc: "assets/logos/roblox-studio.svg" },
        { name: "Blender", logoSrc: "assets/logos/Blender_logo_no_text.svg" },
        { name: "Adobe Illustrator", logoSrc: "assets/logos/adobe-illustrator.svg" }
      ]
    }
  ],

  // CREDENTIAL page, left column. title and detail are required, period is optional.
  experience: [
    {
      title: "Google Cloud Skills Arcade 2026",
      period: "2026",
      detail: "Ultimate Milestone Achiever"
    },
    {
      title: "AWS AI Academy Dicoding",
      detail: "Basic & Beginner Curriculum Graduate"
    },
    {
      title: "Internship at Telkom Akses",
      period: "2024",
      detail: "Applying computer and networking learning to internship activities"
    }
  ],

  // CREDENTIAL page, right column. Clicking a card opens the preview modal.
  // imageSrc: file in assets/certificates/. If the file is missing, a plain notice is shown.
  // url: leave "" for an image-only modal, otherwise an [ OPEN CREDENTIAL LINK ] button appears.
  certificates: [
    {
      title: "AWS AI Academy",
      issuer: "AWS",
      date: "2026",
      imageSrc: "assets/certificates/Sertifikat AWS AI Academy - Yogi Risky Pratama.png",
      url: "https://www.linkedin.com/in/yogi-risky-pratama-b628873a1/details/certifications/"
    },
    {
      title: "Belajar Mechine Learning untuk pemula",
      issuer: "Dicoding",
      date: "2026",
      imageSrc: "assets/certificates/Dicoding Academy Certificate_page-0001.jpg",
      url: "https://www.dicoding.com/certificates/L4PQW55L4PO1"
    },
    {
      title: "Memulai pemrograman dengan python",
      issuer: "Dicoding",
      date: "",
      imageSrc: "assets/certificates/Dicoding Academy Certificate2_page-0001.jpg",
      url: "https://www.dicoding.com/certificates/KEXLMY8MYZG2"
    },
    {
      title: "Spec-Driven development with kiro",
      issuer: "Dicoding",
      date: "",
      imageSrc: "assets/certificates/Dicoding Academy Certificate3_page-0001.jpg",
      url: "https://www.dicoding.com/certificates/6RPNOY614X2M"
    },
    {
      title: "Belajar dasar cloud dan Gen AI di AWS",
      issuer: "Dicoding",
      date: "",
      imageSrc: "assets/certificates/Dicoding Academy Certificate3_page-0001.jpg",
      url: "https://www.dicoding.com/certificates/L4PQW5614PO1"
    },
    {
      title: "Introduction to cyber security",
      issuer: "Cisco",
      date: "",
      imageSrc: "assets/certificates/Introduction_to_Cybersecurity_certificate_yogiriskypratama610-gmail-com_f129e5f1-383b-407b-8eb1-4634d9b6bb38_page-0001.jpg",
      url: ""
    }
  ],

  // Edit 'url' to point directly to each GitHub repository or live demo.
  projects: [
    {
      title: "Anime streaming website",
      description: "Simple anime streaming website prototype",
      iconType: "unsri",
      url: "https://github.com/MRY-1091/First_web.git"
    },
    {
      title: "Employee Payroll System",
      description: "PHP and MySQL payroll platform for multiple roles with automated PTKP calculations and activity logs.",
      iconType: "unsri",
      url: "https://github.com/MRY-1091/Sistem_penggajian.git"
    },
    {
      title: "Roblox parkour map",
      description: "Roblox parkour map with a giant tree theme",
      iconType: "controller",
      url: "https://www.roblox.com/share?code=f97030171390d644a5d4809d23c2f849&type=ExperienceDetails&stamp=1796960456135"
    },
    {
      title: "Financial Transaction Segmentation and Classification",
      description: "End-to-end machine learning pipeline using K-Means clustering and Random Forest to segment and classify financial transactions.",
      iconType: "love",
      url: "https://github.com/MRY-1091/financial-transaction-clustering-classification"
    },
    {
      title: "JAVA-BASED PRINTING AND PHOTOCOPY SERVICE SYSTEM",
      description: "Java-based printing and photocopy service system",
      iconType: "unsri",
      url: "https://github.com/MRY-1091/Java-based-printing-and-photocopy-service-system"
    }
  ],

  // Edit social destination URLs directly here.
  // `display` is the text shown under each large icon on CONTACTS (falls back to `handle`).
  contacts: {
    subtitle: "Open for development collaboration, design, and building games. Feel free to reach out directly through any channel below.",
    instagram: { label: "IG", handle: "@yogi.rizki.7121", display: "@yogi.rizki.7121", url: "https://www.instagram.com/yogi.rizki.7121/" },
    email: { label: "EMAIL", address: "yogirizki9335@gmail.com", display: "yogirizki9335@gmail.com" },
    linkedin: { label: "LINKEDIN", handle: "Yogi Risky Pratama", display: "Yogi Risky Pratama", url: "https://www.linkedin.com/in/yogi-risky-pratama-b628873a1" },
    github: { label: "GITHUB", handle: "MRY-1091", display: "github.com/MRY-1091", url: "https://github.com/MRY-1091" }
  },

  // Interface strings.
  ui: {
    nav: [
      { id: "home", label: "HOME" },
      { id: "about", label: "ABOUT" },
      { id: "credential", label: "CREDENTIAL" },
      { id: "works", label: "WORKS" },
      { id: "contact", label: "CONTACT" }
    ],
    scrollCue: "[ SCROLL TO EXPLORE ]",
    aboutHeading: "ABOUT ME",
    skillsHeading: "SKILLS",
    experienceHeading: "EXPERIENCE",
    credentialHeading: "CREDENTIAL",
    certificatesHeading: "CERTIFICATES",
    worksHeading: "WORKS",
    contactsHeading: "CONTACTS",
    viewProject: "[ VIEW PROJECT ]",
    viewCertificate: "[ VIEW CERTIFICATE ]",
    openCredential: "[ OPEN CREDENTIAL LINK ]",
    close: "[ CLOSE ]",
    imageMissing: "Certificate image not found. Place the file at",
    copied: "[ COPIED TO CLIPBOARD ]"
  }
};
