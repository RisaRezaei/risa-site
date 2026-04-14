# Risa — Research Journal

Personal research portfolio & blog with interactive 3D globe, dark/light mode, and bilingual (EN/FA) support.

## 🚀 Deploy to GitHub Pages

### Step 1: Create a GitHub Repo
1. Go to [github.com/new](https://github.com/new)
2. Name it `risa-site` (or anything you want)
3. Make it **Public**
4. Do NOT initialize with README

### Step 2: Update Config
Open `vite.config.js` and change the `base` to match your repo name:
```js
base: '/YOUR-REPO-NAME/',
```
If using a custom domain, set `base: '/'`

### Step 3: Push Code
```bash
cd risa-site
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPO-NAME.git
git push -u origin main
```

### Step 4: Deploy
```bash
npm run deploy
```

### Step 5: Enable GitHub Pages
1. Go to repo **Settings** → **Pages**
2. Source: **Deploy from a branch**
3. Branch: **gh-pages** / **(root)**
4. Save

Your site will be live at: `https://YOUR-USERNAME.github.io/YOUR-REPO-NAME/`

## 🏠 Custom Domain (Optional)
1. Buy a domain (Namecheap, Cloudflare, etc.)
2. In repo Settings → Pages → Custom domain, enter your domain
3. Add DNS records as GitHub instructs
4. Set `base: '/'` in `vite.config.js`
5. Re-run `npm run deploy`

## ✏️ Adding Content
Edit `src/App.jsx` — find the `POSTS` array at the top and add entries:
```js
{
  id: "unique-slug",
  type: "blog",          // project | research | blog | note | publication | field-note
  status: "completed",   // active | completed | draft | archived
  title: "Your Title",
  titleFa: "عنوان فارسی",
  excerpt: "Short description...",
  excerptFa: "توضیح کوتاه...",
  body: "Full content.\n\nSupports paragraphs.",
  bodyFa: "محتوای کامل.",
  tags: ["Tag1", "Tag2"],
  date: "2026-04",
  pinned: false,
  palette: "wetland",    // wetland | terrain | arid | water
}
```

## 🛠 Development
```bash
npm install      # Install dependencies
npm run dev      # Local dev server
npm run build    # Production build
npm run deploy   # Build + deploy to GitHub Pages
```
