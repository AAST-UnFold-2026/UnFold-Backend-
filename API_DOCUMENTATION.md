# UnFold Backend — API Documentation

**Version:** 1.0.0  
**Base URL:** `http://localhost:5000`  
**Auth mechanism:** Bearer JWT token in `Authorization` header  
**Date:** March 2026

> Alignment note (2026-04-22): `.env.example` currently sets `PORT=5001`, and `server.js` uses `process.env.PORT || 5000` with fallback to the next free port. Treat runtime env and startup logs as authoritative for active local port.  
> Role note: backend user role enum currently includes `student`, `professor`, `admin`, and `company`.

---

## Table of Contents

1. [Project Structure](#1-project-structure)
2. [Authentication](#2-authentication)
3. [Profile — Contact & Avatar](#3-profile--contact--avatar)
4. [Profile — Skills](#4-profile--skills)
5. [Profile — Education](#5-profile--education)
6. [Profile — Experience](#6-profile--experience)
7. [Profile — Courses](#7-profile--courses)
8. [Profile — Volunteering](#8-profile--volunteering)
9. [Profile — Certifications](#9-profile--certifications)
11. [Profile — Languages](#11-profile--languages)
12. [Profile — Military](#12-profile--military)
13. [Profile — Rank / Gamification](#13-profile--rank--gamification)
14. [Users (Admin)](#14-users-admin)
15. [Projects](#15-projects)
16. [Error Responses](#16-error-responses)
17. [Database Models](#17-database-models)
18. [localStorage → API Mapping](#18-localstorage--api-mapping)
19. [Big Projects](#19-big-projects)
20. [Content (Events, Posts, Newsletters)](#20-content)
21. [Messaging (Conversations, Messages)](#21-messaging)

---

## 1. Project Structure

```
Backend/
  server.js
  package.json
  uploads/avatars/
  src/
    config/
      db.js
    middleware/
      auth.js
      upload.js
      errorHandler.js
    utils/
      rankTiers.js
    modules/
      auth/
        auth.controller.js
        auth.routes.js
      user/
        index.js
        models/
          User.js
          Education.js
          Experience.js
          Course.js
          Volunteering.js
          Certification.js
        controllers/
          profile.controller.js
          skills.controller.js
          education.controller.js
          experience.controller.js
          courses.controller.js
          volunteering.controller.js
          certifications.controller.js
          rank.controller.js
          admin.controller.js
        routes/
          profile.routes.js
          admin.routes.js
      project/
        project.model.js
        project.controller.js
        project.routes.js
```

---

## 2. Authentication

Base path: `/api/auth`

### POST `/api/auth/register`

Creates a new user account.

**Auth required:** No

**Request body:**
```json
{
  "firstName": "John",
  "lastName": "Doe",
  "email": "john@example.com",
  "password": "secret123",
  "passwordConfirm": "secret123",
  "projects": [
    {
      "name": "UnFold",
      "description": "Career platform",
      "technologies": ["Next.js", "Express"],
      "url": "https://github.com/...",
      "liveUrl": "https://unfold.app"
    }
  ]
}
```

**Response `201`:**
```json
{
  "success": true,
  "message": "User registered",
  "token": "eyJhbGciOi...",
  "user": {
    "id": "660f1a...",
    "firstName": "John",
    "lastName": "Doe",
    "email": "john@example.com",
    "role": "student"
  }
}
```

---

### POST `/api/auth/login`

Authenticates a user and returns a JWT.

**Auth required:** No

**Request body:**
```json
{
  "email": "john@example.com",
  "password": "secret123"
}
```

**Response `200`:**
```json
{
  "success": true,
  "message": "Logged in",
  "token": "eyJhbGciOi...",
  "user": {
    "id": "660f1a...",
    "firstName": "John",
    "lastName": "Doe",
    "email": "john@example.com",
    "role": "student"
  }
}
```

---

### GET `/api/auth/me`

Returns the currently authenticated user.

**Auth required:** Yes (Bearer token)

**Response `200`:**
```json
{
  "success": true,
  "user": { "...full user object..." }
}

---

### POST `/api/auth/logout`

Invalidates the session (client-side token removal is still required).

**Auth required:** Yes

**Response `200`:**
```json
{
  "success": true,
  "message": "Logged out successfully"
}
```
```

---

## 3. Profile — Contact & Avatar

Base path: `/api/profile`  
**Auth required:** Yes (Bearer token)  
**Role required:** `student`

### GET `/api/profile`

Returns the full profile for the authenticated user.

**Response `200`:**
```json
{
  "id": "660f1a...",
  "firstName": "John",
  "lastName": "Doe",
  "username": "john@example.com",
  "bio": "Full-stack developer",
  "location": "Cairo, Egypt",
  "phone": "+201234567890",
  "email": "john@example.com",
  "linkedin": "https://linkedin.com/in/johndoe",
  "github": "https://github.com/johndoe",
  "avatarUrl": "/uploads/avatars/660f1a-abc123.png"
}
```

---

### PUT `/api/profile`

Updates contact/bio fields.

**Request body** (all fields optional):
```json
{
  "username": "john@example.com",
  "bio": "Student & developer (max 500 chars)",
  "location": "Cairo, Egypt",
  "phone": "+201234567890",
  "email": "john@example.com",
  "linkedin": "https://linkedin.com/in/johndoe",
  "github": "https://github.com/johndoe",
  "projects": []
}
```

**Response `200`:** Same shape as `GET /api/profile`.

---

### POST `/api/profile/avatar`

Uploads or replaces the profile avatar image.

**Content-Type:** `multipart/form-data`  
**Field name:** `avatar`  
**Constraints:** Max 5 MB, accepted types: `image/jpeg`, `image/png`, `image/webp`

**Response `200`:**
```json
{
  "avatarUrl": "/uploads/avatars/660f1a-abc123.png"
}
```

**Errors:**
| Status | When |
|--------|------|
| 400 | No file provided |
| 413 | File exceeds 5 MB |
| 422 | Invalid file type |

---

### DELETE `/api/profile/avatar`

Removes the avatar image.

**Response:** `204 No Content`

---

## 4. Profile — Skills

### GET `/api/profile/skills`

**Response `200`:**
```json
{
  "skills": ["React.js", "Next.js", "Tailwind CSS"]
}
```

---

### PUT `/api/profile/skills`

Replaces the entire skills array.

**Request body:**
```json
{
  "skills": ["React.js", "Node.js", "MongoDB"]
}
```

**Constraints:**
- Max 50 skills
- Each skill: max 100 chars, trimmed, duplicates removed

**Response `200`:**
```json
{
  "skills": ["React.js", "Node.js", "MongoDB"]
}
```

---

## 5. Profile — Education

### GET `/api/profile/education`

**Response `200`:**
```json
{
  "education": [
    {
      "_id": "660f1b...",
      "userId": "660f1a...",
      "school": "Cairo University",
      "degree": "Bachelor's",
      "fieldOfStudy": "Computer Science",
      "startMonth": "September",
      "startYear": "2020",
      "endMonth": "June",
      "endYear": "2024",
      "grade": "3.8",
      "activities": "ACM Club, Robotics Team",
      "description": "Focused on AI and web development.",
      "skills": ["Python", "Machine Learning"],
      "createdAt": "2026-03-09T12:00:00.000Z",
      "updatedAt": "2026-03-09T12:00:00.000Z"
    }
  ]
}
```

---

### PUT `/api/profile/education`

Replaces the entire education array (send the full list).

**Request body:**
```json
{
  "education": [
    {
      "id": null,
      "school": "Cairo University (required)",
      "degree": "Bachelor's",
      "fieldOfStudy": "Computer Science",
      "startMonth": "September",
      "startYear": "2020",
      "endMonth": "June",
      "endYear": "2024",
      "grade": "3.8",
      "activities": "ACM Club",
      "description": "Max 2000 chars",
      "skills": ["Python"]
    }
  ]
}
```

**Constraints:**
- Max 20 entries
- `school` is required per entry

**Response `200`:** Returns `{ "education": [...] }` with server-generated `_id` and timestamps.

---

### DELETE `/api/profile/education/:id`

Deletes a single education entry by its `_id`.

**Response:** `204 No Content`

---

## 6. Profile — Experience

### GET `/api/profile/experience`

**Response `200`:**
```json
{
  "experience": [
    {
      "_id": "660f1c...",
      "userId": "660f1a...",
      "company": "TechCorp",
      "role": "Frontend Developer",
      "employmentType": "Internship",
      "location": "Remote",
      "startMonth": "June",
      "startYear": "2023",
      "endMonth": "",
      "endYear": "",
      "description": "Built the company dashboard.",
      "skills": ["React", "TypeScript"],
      "createdAt": "2026-03-09T12:00:00.000Z",
      "updatedAt": "2026-03-09T12:00:00.000Z"
    }
  ]
}
```

---

### PUT `/api/profile/experience`

Replaces the full experience array.

**Request body:**
```json
{
  "experience": [
    {
      "id": null,
      "company": "TechCorp (required)",
      "role": "Frontend Developer (required)",
      "employmentType": "Internship",
      "location": "Remote",
      "startMonth": "June",
      "startYear": "2023",
      "endMonth": "",
      "endYear": "",
      "description": "Max 3000 chars",
      "skills": ["React"]
    }
  ]
}
```

**Constraints:**
- Max 30 entries
- `company` and `role` required per entry
- Empty `endMonth`/`endYear` = current/present position

**Response `200`:** Returns `{ "experience": [...] }` with `_id` and timestamps.

---

### DELETE `/api/profile/experience/:id`

**Response:** `204 No Content`

---

## 7. Profile — Courses

### GET `/api/profile/courses`

**Response `200`:**
```json
{
  "courses": [
    {
      "_id": "660f1d...",
      "userId": "660f1a...",
      "title": "React - The Complete Guide",
      "provider": "Udemy",
      "completionDate": "2024-06-15",
      "certificateUrl": "https://udemy.com/cert/123",
      "createdAt": "2026-03-09T12:00:00.000Z",
      "updatedAt": "2026-03-09T12:00:00.000Z"
    }
  ]
}
```

---

### PUT `/api/profile/courses`

**Request body:**
```json
{
  "courses": [
    {
      "id": null,
      "title": "React - The Complete Guide (required)",
      "provider": "Udemy (required)",
      "completionDate": "2024-06-15",
      "certificateUrl": "https://udemy.com/cert/123"
    }
  ]
}
```

**Constraints:**
- Max 50 entries
- `title` and `provider` required per entry

**Response `200`:** Returns `{ "courses": [...] }`

---

### DELETE `/api/profile/courses/:id`

**Response:** `204 No Content`

---

## 8. Profile — Volunteering

### GET `/api/profile/volunteering`

**Response `200`:**
```json
{
  "volunteering": [
    {
      "_id": "660f1e...",
      "userId": "660f1a...",
      "organization": "Red Cross",
      "role": "Volunteer Coordinator",
      "period": "Jan 2023 - Jun 2023",
      "description": "Organized blood donation drives.",
      "createdAt": "2026-03-09T12:00:00.000Z",
      "updatedAt": "2026-03-09T12:00:00.000Z"
    }
  ]
}
```

---

### PUT `/api/profile/volunteering`

**Request body:**
```json
{
  "volunteering": [
    {
      "id": null,
      "organization": "Red Cross (required)",
      "role": "Volunteer Coordinator (required)",
      "period": "Jan 2023 - Jun 2023",
      "description": "Max 2000 chars"
    }
  ]
}
```

**Constraints:**
- Max 30 entries
- `organization` and `role` required per entry

**Response `200`:** Returns `{ "volunteering": [...] }`

---

### DELETE `/api/profile/volunteering/:id`

**Response:** `204 No Content`

---

## 9. Profile — Certifications

### GET `/api/profile/certifications`

**Response `200`:**
```json
{
  "certifications": [
    {
      "_id": "660f1f...",
      "userId": "660f1a...",
      "name": "AWS Solutions Architect",
      "organization": "Amazon Web Services",
      "issueMonth": "March",
      "issueYear": "2025",
      "expirationMonth": "March",
      "expirationYear": "2028",
      "credentialId": "ABC-123-XYZ",
      "credentialUrl": "https://aws.amazon.com/verify/ABC123",
      "skills": ["AWS", "Cloud Architecture"],
      "createdAt": "2026-03-09T12:00:00.000Z",
      "updatedAt": "2026-03-09T12:00:00.000Z"
    }
  ]
}
```

---

### PUT `/api/profile/certifications`

**Request body:**
```json
{
  "certifications": [
    {
      "id": null,
      "name": "AWS Solutions Architect (required)",
      "organization": "Amazon Web Services (required)",
      "issueMonth": "March",
      "issueYear": "2025",
      "expirationMonth": "",
      "expirationYear": "",
      "credentialId": "ABC-123-XYZ",
      "credentialUrl": "https://aws.amazon.com/verify/ABC123",
      "skills": ["AWS", "Cloud Architecture"]
    }
  ]
}
```

**Constraints:**
- Max 50 entries
- `name` and `organization` required per entry
- Empty `expirationMonth`/`expirationYear` = no expiry

**Response `200`:** Returns `{ "certifications": [...] }`

---

### DELETE `/api/profile/certifications/:id`

**Response:** `204 No Content`

---

## 11. Profile — Languages

### GET `/api/profile/languages`
**Response `200`:**
```json
{
  "success": true,
  "languages": [
    { "language": "English", "proficiency": "fluent" }
  ]
}
```

### POST `/api/profile/languages`
Creates a single language entry.
**Request body:**
```json
{
  "language": "Arabic",
  "proficiency": "native"
}
```

### PUT `/api/profile/languages`
Replaces all languages.
**Request body:** `{ "languages": [...] }`

---

## 12. Profile — Military

### GET `/api/profile/military`
Returns the current military status.
**Response `200`:** 
```json
{ 
  "success": true, 
  "military": { "status": "Completed" } 
}
```

### POST `/api/profile/military`
Updates the military status.
**Request body:**
```json
{
  "status": "Completed"
}
```
*Valid statuses: `Completed`, `Exempted`, `Postponed`.*

---


## 13. Profile — Rank / Gamification

### GET `/api/profile/rank`

**Response `200`:**
```json
{
  "completedTasks": 12,
  "currentRank": {
    "name": "Evaluation",
    "tasksRequired": 10,
    "tier": 2
  },
  "nextRank": {
    "name": "Builder",
    "tasksRequired": 20,
    "tier": 3
  },
  "progress": 20
}
```

### Rank Tiers Reference

| Tier | Name       | Tasks Required |
|------|------------|---------------|
| 0    | Newcomer   | 0             |
| 1    | Explorer   | 5             |
| 2    | Evaluation | 10            |
| 3    | Builder    | 20            |
| 4    | Specialist | 35            |
| 5    | Expert     | 50            |
| 6    | Master     | 75            |
| 7    | Legend     | 100           |

---

### POST `/api/profile/rank/increment`

Increments `completedTasks` by 1 (called when user completes a task).

**Response `200`:** Same shape as `GET /api/profile/rank` with updated values.

---

### POST `/api/profile/rank/reset`

Resets `completedTasks` to 0.

**Response `200`:** Same shape as `GET /api/profile/rank` with zeroed values.

---

## 14. Users (Admin)

Base path: `/api/users`

### GET `/api/users`

Lists all users. **Admin only.**

**Auth required:** Yes  
**Role required:** `admin`

**Response `200`:**
```json
{
  "success": true,
  "users": [ { "...user objects without password..." } ]
}
```

---

### GET `/api/users/:id`

Gets a single user by ID.

**Auth required:** Yes

**Response `200`:**
```json
{
  "success": true,
  "user": { "...user object..." }
}
```

---

### PUT `/api/users/:id`

Updates a user. Only the user themselves or an admin can update.

**Auth required:** Yes

**Response `200`:**
```json
{
  "success": true,
  "user": { "...updated user object..." }
}
```

---

### DELETE `/api/users/:id`

**Status:** Fully Implemented.

Deletes a user account and triggers a **cascading delete** for all associated profile records.
**Role required:** `admin` (or the user themselves)

Automatically purges records from:
- `Education`, `Experience`, `Certification`, `Course`, `Volunteering`, `Language`, `Military`.
- `Projects` (where user is the sole owner).

---

---

## 15. Projects

Base path: `/api/projects`  
**Auth required:** Yes (Bearer token)

### GET `/api/projects`

Lists projects where the user is owner or member.

**Response `200`:**
```json
{
  "success": true,
  "projects": [ { "...project objects with populated owner/members..." } ]
}
```

---

### POST `/api/projects`

Creates a new project.

**Request body:**
```json
{
  "title": "Capstone Project (required)",
  "description": "A graduation project (required)"
}
```

**Response `201`:**
```json
{
  "success": true,
  "project": { "...created project..." }
}
```

---

### GET `/api/projects/:id`

**Response `200`:** Single project with populated members.

---

### PUT `/api/projects/:id`

Updates a project.

**Response `200`:** Updated project.

---

### DELETE `/api/projects/:id`

**Response `200`:**
```json
{
  "success": true,
  "message": "Deleted"
}
```

---

## 16. Error Responses

All errors follow this shape:

```json
{
  "error": "machine_readable_code",
  "message": "Human-readable description"
}
```

| Status | Code                | When                                              |
|--------|---------------------|---------------------------------------------------|
| 400    | `validation_error`  | Missing required field, array limit exceeded, etc. |
| 401    | `unauthorized`      | Missing or invalid JWT token                       |
| 403    | `forbidden`         | Wrong role (e.g. non-student accessing profile)    |
| 404    | `not_found`         | User, entry, or route not found                    |
| 413    | `file_too_large`    | Avatar file exceeds 5 MB                           |
| 422    | `invalid_file_type` | Avatar not JPEG/PNG/WebP                           |
| 500    | `server_error`      | Internal server error                              |

---

## 17. Database Models

### User (extended)

| Field          | Type     | Notes                                         |
|----------------|----------|-----------------------------------------------|
| firstName      | String   | Required                                      |
| lastName       | String   | Required                                      |
| email          | String   | Required, unique, lowercase                   |
| password       | String   | Required, min 6 chars, hashed, select: false  |
| role           | String   | `student` / `professor` / `admin`             |
| status         | String   | `active` / `inactive` / `suspended`           |
| bio            | String   | Max 500 chars                                 |
| location       | String   |                                               |
| phone          | String   |                                               |
| linkedin       | String   | URL                                           |
| github         | String   | URL                                           |
| avatarUrl      | String   | Path to uploaded image                        |
| skills         | [String] | Max 50, each max 100 chars                    |
| completedTasks | Number   | Default 0, used for rank                      |
| createdAt      | Date     | Auto                                          |
| updatedAt      | Date     | Auto                                          |

### Education

| Field       | Type     | Notes                 |
|-------------|----------|-----------------------|
| userId      | ObjectId | Ref → User, indexed   |
| school      | String   | **Required**          |
| degree      | String   |                       |
| fieldOfStudy| String   |                       |
| startMonth  | String   |                       |
| startYear   | String   |                       |
| endMonth    | String   |                       |
| endYear     | String   |                       |
| grade       | String   |                       |
| activities  | String   |                       |
| description | String   | Max 2000 chars        |
| skills      | [String] |                       |

### Experience

| Field          | Type     | Notes                 |
|----------------|----------|-----------------------|
| userId         | ObjectId | Ref → User, indexed   |
| company        | String   | **Required**          |
| role           | String   | **Required**          |
| employmentType | String   | e.g. Internship, Full-time |
| location       | String   |                       |
| startMonth     | String   |                       |
| startYear      | String   |                       |
| endMonth       | String   | Empty = present       |
| endYear        | String   | Empty = present       |
| description    | String   | Max 3000 chars        |
| skills         | [String] |                       |

### Course

| Field          | Type     | Notes            |
|----------------|----------|------------------|
| userId         | ObjectId | Ref → User       |
| title          | String   | **Required**     |
| provider       | String   | **Required**     |
| completionDate | String   | ISO date or empty|
| certificateUrl | String   | URL              |

### Volunteering

| Field        | Type     | Notes            |
|--------------|----------|------------------|
| userId       | ObjectId | Ref → User       |
| organization | String   | **Required**     |
| role         | String   | **Required**     |
| period       | String   | Free text        |
| description  | String   | Max 2000 chars   |

### Certification

| Field           | Type     | Notes            |
|-----------------|----------|------------------|
| userId          | ObjectId | Ref → User       |
| name            | String   | **Required**     |
| organization    | String   | **Required**     |
| issueMonth      | String   |                  |
| issueYear       | String   |                  |
| expirationMonth | String   | Empty = no expiry|
| expirationYear  | String   | Empty = no expiry|
| credentialId    | String   |                  |
| credentialUrl   | String   | URL              |
| skills          | [String] |                  |

### Project

| Field       | Type     | Notes                                            |
|-------------|----------|--------------------------------------------------|
| title       | String   | **Required**                                     |
| description | String   | **Required**                                     |
| owner       | ObjectId | Ref → User                                       |
| members     | Array    | `[{ userId, role: owner/collaborator/viewer }]`  |
| status      | String   | `planning` / `in-progress` / `completed` / `on-hold` |
| dueDate     | Date     |                                                  |
| tags        | [String] |                                                  |
| attachments | Array    | `[{ filename, url, uploadedAt }]`                |
| progress    | Number   | 0–100                                            |

---

## 18. localStorage → API Mapping

| localStorage Key   | API Endpoint                    | Method |
|--------------------|---------------------------------|--------|
| `profile.contact`  | `PUT /api/profile`              | PUT    |
| `profile.avatar`   | `POST /api/profile/avatar`      | POST   |
| `profile.skills`   | `PUT /api/profile/skills`       | PUT    |
| `profile.edu`      | `PUT /api/profile/education`    | PUT    |
| `profile.education`| `PUT /api/profile/education`    | PUT    |
| `profile.exp`      | `PUT /api/profile/experience`   | PUT    |
| `profile.experience`| `PUT /api/profile/experience`  | PUT    |
| `profile.courses`  | `PUT /api/profile/courses`      | PUT    |
| `profile.volunteering` | `PUT /api/profile/volunteering` | PUT |
| `profile.certs`    | `PUT /api/profile/certifications` | PUT  |
| `profile.rank`     | `POST /api/profile/rank/increment` | POST|

---

## Quick Start

```bash
# Install dependencies
npm install

# Set environment variables in .env
MONGODB_URI=mongodb://localhost:27017/unfold
JWT_SECRET=your_jwt_secret
CORS_ORIGIN=http://localhost:3000
NODE_ENV=development

# Run development server
npm run dev
```

All profile endpoints require the `Authorization: Bearer <token>` header and the user must have the `student` role.

---

*Generated for UnFold Backend v1.0.0*

---

## 19. Big Projects

Base path: `/api/big-projects`
**Auth required:** Yes

### GET `/api/big-projects`
Returns all big projects available for recruitment or active state.

### POST `/api/big-projects/:id/apply`
Student applies for a specific role in a big project.

---

## 20. Content

Base path: `/api/content`
**Auth required:** Yes

### GET `/api/content/events`
Returns all professional events (Job Fairs, Workshops, etc.).

### GET `/api/content/posts`
Returns social posts from companies and students.

---

## 21. Messaging

Base path: `/api/messaging`
**Auth required:** Yes

### GET `/api/messaging/conversations`
Lists all active conversations for the authenticated user.

### GET `/api/messaging/conversations/:id/messages`
Returns message history for a specific conversation.
