# UnFold Backend — API Status & Roadmap

This document tracks the implementation status of all backend endpoints, distinguishing between active production APIs and those built for future use (underlying logic ready).

## 1. Authentication & Identity
| Endpoint | Method | Status | Notes |
| :--- | :--- | :--- | :--- |
| `/api/auth/register` | POST | ✅ Implemented | Supports student/company registration. |
| `/api/auth/login` | POST | ✅ Implemented | Returns JWT and user session. |
| `/api/auth/me` | GET | ✅ Implemented | Context retrieval. |
| `/api/auth/check-email` | POST | ✅ Implemented | Availability check. |
| `/api/auth/logout` | POST | ✅ Implemented | Session termination. |
| `/api/auth/update-password` | PUT | ✅ Implemented | Security update. |

## 2. Student Profile (Contact & Socials)
| Endpoint | Method | Status | Notes |
| :--- | :--- | :--- | :--- |
| `/api/profile` | GET/PUT | ✅ Implemented | Includes LinkedIn, GitHub, Location. |
| `/api/profile/avatar` | POST/DELETE| ✅ Implemented | File upload to `/uploads/avatars`. |
| `/api/profile/cv` | POST/DELETE| ✅ Implemented | File upload to `/uploads/cvs`. |
| `/api/profile/projects` | GET/PUT | ✅ Implemented | Mirrored to the global Project collection. |

## 3. Professional & Academic Records
| Endpoint | Method | Status | Notes |
| :--- | :--- | :--- | :--- |
| `/api/profile/skills` | GET/PUT | ✅ Implemented | Array of strings (Max 50). |
| `/api/profile/education` | GET/PUT/DEL| ✅ Implemented | Single or Bulk updates. |
| `/api/profile/experience` | GET/PUT/DEL| ✅ Implemented | Requires company & role. |
| `/api/profile/certifications`| GET/PUT/DEL| ✅ Implemented | Includes skills/credential URLs. |
| `/api/profile/courses` | GET/PUT/DEL| ✅ Implemented | |
| `/api/profile/volunteering` | GET/PUT/DEL| ✅ Implemented | |
| `/api/profile/languages` | GET/POST/PUT| ✅ Implemented | Full language/proficiency support. |
| `/api/profile/military` | GET/POST/PUT| ✅ Implemented | Simplified status model (Completed, Exempted, Postponed). |
| `/api/tasks` | GET | ✅ Implemented | Paginated task list with granular filters. |
| `/api/tasks/stats` | GET | ✅ Implemented | Platform metrics (Active Students/Companies). |
| `/api/tasks/:id/ai-check`| POST | ✅ Implemented | AI integrity check for applications. |

## 4. Administration & Future Endpoints
| Endpoint | Method | Status | Notes |
| :--- | :--- | :--- | :--- |
| `/api/users` | GET | ✅ Implemented | Admin list view. |
| `/api/users/:id` | GET/PUT | ✅ Implemented | Single user management. |
| `/api/users/:id` | DELETE | 🔮 **Future** | **Underlying logic implemented via Mongoose middleware.** The `pre('findOneAndDelete')` hook is ready to cascade-delete all student data, but the route is not yet exposed to avoid accidental deletions during development. |

---

## 5. Architectural Features (Roadmap)

### Cascading Data Cleanup
**Status:** ✅ Implemented (Underlying)
We have implemented a Mongoose `pre` hook on the `User` model. This ensures that if a user is deleted (via Admin API or script), all their related data across the following collections is automatically purged:
- `Education`
- `Experience`
- `Certification`
- `Course`
- `Volunteering`
- `Language`
- `Military`

### Project Mirroring
**Status:** ✅ Implemented
Profile-level projects are automatically mirrored to the global `Project` collection with a `source: 'profile'` tag. This allows students to "publish" their work for recruiters to see in the global task/project board.

---
*Last Updated: April 2026*
