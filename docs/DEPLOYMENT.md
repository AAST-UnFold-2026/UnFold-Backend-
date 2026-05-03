Ran command: `git checkout main`
Ran command: `git branch`
Ran command: `git status`
Ran command: `vercel --deploy`
Ran command: `vercel --prod`
Listed directory unfold-backend-
Viewed DEPLOYMENT.md:1-60
Viewed package.json:1-36
Viewed server.js:1-87
Viewed db.js:1-17
Viewed .env:1-6

To deploy your backend to Render and connect it to MongoDB Atlas, follow these steps. Based on your current setup in `unfold-backend-`, your code is already mostly production-ready.

### 1. MongoDB Atlas Setup (Cloud Database)
Since you are moving away from local MongoDB:
1.  **Create a Cluster:** Log in to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) and create a **Free (Shared)** cluster.
2.  **Database User:** Create a user with a username and password (keep these safe).
3.  **Network Access:** Go to "Network Access" and click **Add IP Address**. Choose **Allow Access From Anywhere (0.0.0.0/0)**. Render uses dynamic IPs, so this is necessary for the free tier.
4.  **Connection String:** Click "Connect" -> "Drivers" -> Copy the connection string. It looks like:
    `mongodb+srv://<username>:<password>@cluster0.xxxx.mongodb.net/?retryWrites=true&w=majority`

---

### 2. Prepare the Backend Code
Your `server.js` and `db.js` are already using `process.env`, which is perfect.

**Crucial Change for Production:**
In `server.js`, you have:
```javascript
app.use(cors({
  origin: true, 
  credentials: true,
}));
```
While this works, it's safer to specify your Vercel URL once you have it.

**Important Note on File Uploads:**
Render's Free Tier has an **ephemeral disk**. This means files saved in your `uploads/` folder will be **deleted** every time the server restarts (which happens daily or whenever you deploy). 
*   **Recommendation:** For the final version, use a service like **Cloudinary** or **AWS S3** for user avatars. For now, just be aware they won't persist.

---

### 3. Deploying to Render
Since your repository is in an Organization, Render might charge for "Team" features if you connect the Org directly. 

**The Easiest Path (Free):**
1.  **Create a Personal Repo:** Create a new private repository on your **personal** GitHub account.
2.  **Push your code:** Push the contents of `unfold-backend-` to that repo.
3.  **Render Web Service:**
    *   Go to [Render Dashboard](https://dashboard.render.com/) -> **New** -> **Web Service**.
    *   Connect your personal GitHub and select the backend repo.
    *   **Runtime:** `Node`
    *   **Build Command:** `npm install`
    *   **Start Command:** `node server.js` (or `npm start`)
4.  **Environment Variables:** Click "Advanced" or go to the "Env Vars" tab and add:
    *   `MONGODB_URI`: (The string you got from Atlas)
    *   `JWT_SECRET`: (A long random string)
    *   `NODE_ENV`: `production`
    *   `PORT`: `10000` (Render usually sets this automatically, but good to have)

---

### 4. Link Frontend (Vercel) to Backend (Render)
Once Render finishes deploying, it will give you a URL (e.g., `https://unfold-backend.onrender.com`).

1.  **Vercel Settings:** Go to your Vercel Dashboard -> Your Project -> **Settings** -> **Environment Variables**.
2.  **Update API URL:** Update `NEXT_PUBLIC_API_URL` to your new Render URL.
3.  **Redeploy Frontend:**
    ```bash
    vercel --prod
    ```

---

### 💡 Pro-Tips for Render
*   **Cold Starts:** Render's free tier "sleeps" after 15 minutes of inactivity. The first request after a long break might take 30 seconds to wake up. This is normal for free hosting.
*   **Health Check:** Your `server.js` already has an `/api/health` endpoint. Render uses this to make sure your app is running.
*   **Logs:** Use the "Logs" tab in Render to see if your `MongoDB Connected` message appears.

**What to do next?**
Once you've pushed your backend code to GitHub and set up Atlas, let me know if you run into any "Connection Refused" or "CORS" errors, and I can help you debug them!