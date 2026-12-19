# TestVeda – Frontend

Responsive React + Vite + Tailwind CSS v4 frontend for **TestVeda**, an online examination, mock test series, PYQ, study material, and analytics platform.

## Key Features

- **Mobile-First Student Portal**: Slide-over navigation drawer, mobile bottom navigation bar, dark/light theme, bilingual (English/Hindi) exam instructions, and distraction-free CBT exam mode with a mobile Question Palette drawer.
- **Full CBT Exam Engine**: Live countdown timer, auto-save answers, mark-for-review, resume on reload, instant scorecards, and detailed answer review.
- **Study Ecosystem**: Previous Year Questions (PYQs), Cloudinary-hosted PDF study materials, Razorpay test/subscription checkout, announcements, and real-time notifications.
- **Responsive Admin Panel**: Mobile-ready dashboard, student/exam/test/question management, analytics charts, and CSV/Excel/PDF report exports.

## Local Setup

```bash
npm install
cp .env.example .env
npm run dev
```

## Environment Variables

- `VITE_API_BASE_URL`: Backend API base URL (e.g. `http://localhost:5000/api`)
- `VITE_MSG91_WIDGET_ID`: MSG91 OTP widget ID
- `VITE_MSG91_TOKEN_AUTH`: MSG91 OTP token auth
