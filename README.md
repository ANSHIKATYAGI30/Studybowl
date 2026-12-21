# **🥗 StudyBowl**

Eat better. Spend smarter. Study stronger. — Balanced, budget-friendly grain bowls built around campus schedules and exam weeks.

### **💡 Overview & Motivation**

College students—especially during exam weeks—often struggle to balance tight budgets, busy class schedules, and proper nutrition. Existing food delivery options either compromise on nutritional transparency or stretch student allowances too thin.
StudyBowl was conceptualized to bridge this gap: a campus-focused meal platform (designed with a Swiggy-style ordering flow) that delivers transparent protein, iron, and fiber estimates under ₹115, complete with hostel-gate delivery slots and automated weekly meal planning.

### **✨ Key Features**

• Budget & Nutrition Matcher: Filter curated bowls by maximum budget (starting at ₹94), dietary preference (e.g., 100% Vegetarian), and nutrition goals (protein-rich, iron-boost, or comfort meals).

• Interactive Custom Bowl Builder: Build bowls step-by-step across Base, Protein, Veggies, and Extras with a live-updating price ticker and real-time nutrition dashboard (Calories, Protein, Iron, Fiber, and % RDA).

• BowlBuddy AI (Nutrition Assistant): An embedded AI assistant grounded in StudyBowl's ingredient database that suggests smart, low-cost upgrades (such as boosting iron absorption with Vitamin C pairings) within the user's budget.

• Weekly Meal Planner & Exam Week Mode: Schedule recurring bowls by day and meal slot with automated weekly budget tracking and daily spending targets.

• Campus-Specific Checkout: Streamlined ordering tailored for students with hostel/library drop-point selection, time-slot scheduling, and Swiggy StudyPay UPI integration.

### **🏗️ System Architecture & User Flow**

The application is structured around four core functional modules designed to guide students from discovery to recurring habit formation:

1. Menu & Nutrition Engine: Maps every ingredient to standardized per-serving macros and micronutrients (protein, iron, fiber) to compute live totals during bowl customization.

2. Budget Guardrails: Tracks active weekly spend against a user-defined weekly cap and daily target, dynamically flagging whether scheduled meals stay within budget.

3. Context-Aware AI Layer: Reads the user's active custom bowl ingredients and price total to recommend targeted nutritional improvements without exceeding budget limits.

### **🛠️ Tech Stack**

• Frontend: [e.g., React / Next.js / Tailwind CSS]

• Backend & Logic: [e.g., Node.js / Express / Python]

• AI Integration: [e.g., Gemini API / OpenAI API for BowlBuddy AI]

• State & Data: [e.g., LocalStorage / MongoDB / PostgreSQL]

### **🚀 Getting Started**

Prerequisites

• [e.g., Node.js v18+ and npm]

Installation & Local Setup

1. Clone the repository:bash
git clone https://github.com/[username]/[repo-name].git
cd [repo-name]
Use code with caution.
2. Install dependencies:bash
npm install
Use code with caution.
3. Configure environment variables (if applicable for BowlBuddy AI):bash
cp .env.example .env
Use code with caution.
4. Start the development server:bash
npm run dev
Use code with caution.

### **🗺️ Roadmap & Future Improvements**

•  Core concept, student nutrition UX, and interactive prototype

•  Live backend integration with real campus kitchen inventory

•  Group ordering and split-bill support for hostel roommates

•  Automated exam-week calendar sync for smart meal reminders
