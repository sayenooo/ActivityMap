# ActivityMap — COCOMO Estimation

**Status:** Provisional calculation from original course planning; adapted to the official 13-week proposal and React Native/Supabase stack. **Do not interpret the 13.01 person-month result as a validated estimate or as a 13-week delivery promise.**

**Version:** 1.0  
**Status:** Final — Week 4  
**Project:** ActivityMap mobile application

---

## 1. Purpose

This document provides the Week 4 effort and schedule estimate for ActivityMap using the Basic COCOMO model.

The estimate is intended for academic project planning. It is not treated as an exact prediction because ActivityMap uses modern frameworks, reusable libraries, generated project scaffolding, and third-party map components that are not well represented by the original COCOMO assumptions.

---

## 2. Selected COCOMO Mode

ActivityMap is tentatively classified as an **Organic** project because:

- the project is relatively small;
- the development team is small;
- the application domain is understandable;
- the project uses familiar general-purpose technologies rather than highly constrained hardware;
- the system does not have hard real-time or safety-critical requirements;
- the architecture is a conventional mobile client + REST backend + relational database system.

Therefore, the Basic COCOMO Organic formulas are used.

### Effort

```text
Effort = 2.4 × (KLOC)^1.05 person-months
```

### Development Time

```text
Development Time = 2.5 × (Effort)^0.38 months
```

### Average Staffing

```text
Average Staff = Effort / Development Time
```

---

## 3. Estimated Software Size

The estimate counts custom application source code only. It excludes generated framework scaffolding, third-party library source code, build artifacts, package dependencies, and generated files.

| Area | Estimated KLOC |
|---|---:|
| React Native application shell, navigation, authentication/profile UI | 0.7 |
| Map discovery, markers, search/filter UI | 0.7 |
| Activity details, create/edit, participation, My Activities UI | 0.7 |
| Activity chat UI and client-side state | 0.6 |
| FastAPI authentication and user services/API | 0.5 |
| Activity, participation and lifecycle services/API | 0.8 |
| Chat, messages and chat-access backend | 0.6 |
| Supabase access, RLS, moderation and integration support | 0.4 |
| **Estimated total** | **5.0 KLOC** |

The 5.0 KLOC figure was estimated before the official React Native/Supabase alignment. It is retained as a **provisional historical size assumption**, not a verified size estimate for the migrated technology stack. Re-estimate after the React Native and Supabase implementation is scoped.

---

## 4. Basic COCOMO Calculation

Using:

```text
KLOC = 5.0
```

### 4.1 Estimated Effort

```text
Effort = 2.4 × (5.0)^1.05
       ≈ 13.01 person-months
```

### 4.2 Estimated Development Time

```text
Development Time = 2.5 × (13.01)^0.38
                 ≈ 6.63 months
```

### 4.3 Average Staffing

```text
Average Staff = 13.01 / 6.63
              ≈ 1.96 persons
```

### COCOMO Result

| Metric | Estimate |
|---|---:|
| Estimated size | 5.0 KLOC |
| Effort | 13.01 person-months |
| Development time | 6.63 months |
| Average staffing | 1.96 persons |

---

## 5. Interpretation for the Semester Project

The raw COCOMO schedule is longer than the academic semester implementation window. This does not mean the project is automatically infeasible.

The difference is expected because Basic COCOMO was designed for conventional software projects and does not directly account for the productivity gained from:

- React Native widgets and packages;
- FastAPI framework functionality;
- ORM/database libraries;
- third-party map SDKs;
- authentication libraries;
- reusable UI components;
- modern IDE and testing support;
- parallel work by multiple team members;
- deliberately limited MVP scope.

For ActivityMap, COCOMO is therefore used primarily as a **relative effort baseline** rather than as the semester calendar itself.

The practical project schedule remains the approved 13-week course roadmap. Scope shall be controlled so that the team implements the core MVP rather than attempting to match an unrestricted commercial product.

---

## 6. Effort Distribution by Work Area

The estimated effort should be distributed approximately across the following areas.

| Work Area | Approx. Share | Approx. Effort |
|---|---:|---:|
| Requirements, planning and design | 15% | 1.95 PM |
| Mobile application | 24% | 3.12 PM |
| Backend/API and business logic | 22% | 2.86 PM |
| Database and persistence | 10% | 1.30 PM |
| Chat and lifecycle integration | 10% | 1.30 PM |
| Security and authorization | 7% | 0.91 PM |
| Testing and quality assurance | 8% | 1.04 PM |
| Deployment, documentation and handover | 4% | 0.52 PM |
| **Total** | **100%** | **13.00 PM** |

Values are rounded for planning.

---

## 7. Estimation Assumptions

The original numerical estimate assumes (to be revalidated for React Native/Supabase):

1. MVP scope remains frozen after the requirements baseline.
2. Machine-learning recommendations are not part of the initial MVP.
3. Payments, voice/video communication, advanced social-network features and enterprise moderation are excluded.
4. One activity has one participant group chat.
5. Chat supports core text messaging rather than a full commercial messaging platform.
6. The map uses an existing map provider/library rather than a custom map engine.
7. React Native is used for the mobile client.
8. FastAPI is used for the backend.
9. Supabase-managed PostgreSQL is used for persistent storage, including access-policy work.
10. The team reuses suitable libraries instead of reimplementing standard infrastructure.

---

## 8. Estimation Risks

The estimate may increase if:

- real-time chat infrastructure becomes substantially more complex than expected;
- map/geolocation integration requires significant platform-specific work;
- authentication or authorization is redesigned late;
- UI scope expands beyond the approved screens;
- moderation grows beyond the basic MVP;
- requirements change after design begins;
- integration is delayed until late in the semester.

The primary mitigation is incremental development with early vertical integration.

---

## 9. Week 4 Estimation Conclusion

ActivityMap is estimated at approximately **5.0 KLOC** of custom production code.

Under Basic COCOMO Organic mode, this corresponds to approximately:

- **13.01 person-months of effort**;
- **6.63 months of nominal development time**;
- **1.96 average developers** under the original COCOMO schedule assumptions.

For the academic project, the team will use the 13-week course roadmap, framework reuse, parallel development, and strict MVP scope control to deliver the system within the semester.