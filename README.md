# 🔍 Smart Lost & Found — Plateforme Distribuée de Détection d'Objets Perdus & Trouvés

[![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688.svg?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.x-6DB33F.svg?logo=springboot&logoColor=white)](https://spring.io/projects/spring-boot)
[![Spring Cloud Gateway](https://img.shields.io/badge/Spring%20Cloud-Gateway-6DB33F.svg)](https://spring.io/projects/spring-cloud-gateway)
[![React](https://img.shields.io/badge/React-18-61DAFB.svg?logo=react&logoColor=black)](https://react.dev)
[![RabbitMQ](https://img.shields.io/badge/RabbitMQ-CloudAMQP-FF6600.svg?logo=rabbitmq&logoColor=white)](https://www.rabbitmq.com)
[![MySQL](https://img.shields.io/badge/MySQL-8.0-4479A1.svg?logo=mysql&logoColor=white)](https://www.mysql.com)

**Smart Lost & Found** est une application web distribuée et orientée événements (*Event-Driven Architecture*) permettant de déclarer, rechercher et mettre en correspondance automatique des objets perdus (**LOST**) et trouvés (**FOUND**) à l'aide d'un moteur de similarité sémantique et d'une distribution temps réel des notifications via RabbitMQ.

---

## 🏛️ Architecture Globale du Système

Le projet est structuré selon les principes d'une **architecture microservices découplée** :

```
                                  ┌────────────────────────┐
                                  │   Navigateur Client    │
                                  │ React 18 + Vite (SaaS) │
                                  └───────────┬────────────┘
                                              │ :5173 / :3000
                                              ▼
                             ┌─────────────────────────────────┐
                             │    API Gateway (Spring Cloud)   │
                             │   Routage unique & Gestion CORS │
                             │           Port 8080/8085        │
                             └────────┬───────────────┬────────┘
                                      │               │
                 /api/items/**        │               │ /api/notifications/**
                 /api/auth/**         │               │
                                      ▼               ▼
        ┌───────────────────────────────────┐   ┌───────────────────────────────────┐
        │       item-service (FastAPI)      │   │  notification-service (Spring)    │
        │ - CRUD Objets (Lost & Found)      │   │ - Réception des correspondances   │
        │ - Authentification JWT & Bcrypt   │   │ - Gestion état de lecture         │
        │ - Moteur de Matching Intelligent  │   │ - Alertes temps réel pour usagers │
        │             Port 8000             │   │             Port 8083             │
        └───────┬───────────────────┬───────┘   └───────▲───────────────────┬───────┘
                │                   │                   │                   │
                │ SQL               │ AMQP              │ AMQP Consumer     │ SQL
                ▼                   ▼                   │                   ▼
        ┌───────────────┐   ┌───────────────────────────┴───┐       ┌────────────────────────┐
        │  MySQL 8.0    │   │      RabbitMQ / CloudAMQP     │       │       MySQL 8.0        │
        │   (item_db)   │   │ Exchange: smartlostfound.exch │       │ (smart_lost_found_not) │
        │ Items + Users │   │ - Routing Key: item.created   │       │     Notifications      │
        └───────────────┘   │ - Routing Key: match.found    │       └────────────────────────┘
                            └───────────────────────────────┘
```

---

## 🧩 Composants & Microservices

| Service | Technologie | Port | Description & Responsabilités |
|---|---|---|---|
| **api-gateway** | Spring Cloud Gateway (WebFlux) | `8085` (ou `8080`) | Point d'entrée unique, routage dynamique (`/api/auth`, `/api/items`, `/api/matching`, `/api/notifications`), CORS centralisé. |
| **item-service** | FastAPI, SQLAlchemy, Bcrypt, PyJWT | `8000` | Inscription/Connexion sécurisée, CRUD objets, publication asynchrone `ItemCreated` vers RabbitMQ. |
| **matching-service** | Spring Boot, Spring AMQP, JPA | `8082` | Consommateur `ItemCreated`, moteur de calcul de similarité, gestion des correspondances (`/api/matching`), publication `MatchFound`. |
| **notification-service** | Spring Boot, Spring AMQP, JPA | `8083` | Consommateur d'événements RabbitMQ (`match.found`), gestion des notifications par utilisateur. |
| **frontend** | React 18, Vite, Lucide Icons, Axios | `5173` (ou `3000`) | Interface utilisateur moderne SaaS (Linear / Bento Grid), authentification JWT, matching, polling temps réel. |

---

## ⚡ Flux Événementiel & Moteur de Matching Intelligent

1. Un utilisateur déclare un objet perdu ou trouvé via le formulaire (`POST /api/items`).
2. L'objet est persisté dans MySQL avec le statut initial `PENDING`.
3. Une tâche d'arrière-plan publie l'événement `ItemCreated` sur l'échange partagé RabbitMQ `smartlostfound.exchange`.
4. Le **Matching Engine** compare immédiatement l'objet avec les objets existants du type opposé (`LOST` ↔ `FOUND`) :
   * **Catégorie identique :** +40 points
   * **Couleur identique :** +25 points
   * **Lieu concordant :** +20 points
   * **Mots-clés dans titre/description :** jusqu'à +15 points
5. Si le score est supérieur ou égal à **60%** :
   * Les deux objets passent au statut `MATCHED`.
   * Un événement `MatchFoundEvent` est publié sur la routing key `match.found`.
6. Le `notification-service` consomme l'événement et enregistre la notification en base de données.
7. Le Dashboard React reçoit la notification et affiche un Toast instantané avec le score de similarité.

---

## 📡 Endpoints de l'API REST

### 1. Authentification (`/api/auth`)
* `POST /api/auth/register` : Inscription d'un utilisateur (hachage Bcrypt, JWT).
* `POST /api/auth/login` : Connexion et récupération du jeton JWT.
* `GET /api/auth/me` : Profil de l'utilisateur connecté (`Bearer <token>`).
* `GET /api/auth/users` : Liste de tous les utilisateurs (mode démo/test).

### 2. Gestion des Objets (`/api/items`)
* `POST /api/items` : Déclarer un nouvel objet.
* `GET /api/items` : Lister les objets (filtres `type=LOST|FOUND`, `status`, `user_id`).
* `GET /api/items/{id}` : Détails d'un objet.
* `PUT /api/items/{id}` : Mettre à jour un objet.
* `PATCH /api/items/{id}/status` : Mettre à jour le statut (`PENDING`, `MATCHED`, `CLAIMED`, `ARCHIVED`).
* `DELETE /api/items/{id}` : Supprimer un objet.

### 3. Notifications (`/api/notifications`)
* `GET /api/notifications/user/{userId}` : Récupérer toutes les notifications d'un utilisateur.
* `GET /api/notifications/user/{userId}/unread` : Récupérer uniquement les non lues.
* `GET /api/notifications/user/{userId}/unread/count` : Compteur de notifications non lues.
* `PUT /api/notifications/{id}/read` : Marquer une notification comme lue.
* `PUT /api/notifications/user/{userId}/read-all` : Tout marquer comme lu.
* `DELETE /api/notifications/{id}` : Supprimer une notification.
* `POST /api/notifications/test` : Générer une notification de test manuellement.

---

## 🚀 Guide de Démarrage Rapide

### Option A : Déploiement Complet avec Docker Compose (Recommandé)

```bash
# 1. Cloner et se placer dans le projet
cd smart-lost-found

# 2. Configurer les variables d'environnement
cp .env.example .env

# 3. Lancer l'ensemble des conteneurs (MySQL, RabbitMQ, Gateway, Services, Frontend)
docker compose up --build
```

Services accessibles :
* **Frontend :** http://localhost:3000
* **API Gateway :** http://localhost:8080
* **Swagger Item Service :** http://localhost:8000/docs
* **RabbitMQ Management UI :** http://localhost:15672 (user: `guest` / pass: `guest`)

---

### Option B : Lancement en Local (Développement Pas à Pas)

#### Prérequis :
* MySQL démarré (ex. XAMPP) sur le port 3306.
* Python 3.10+
* Java JDK 17+ (ou 21) & Maven
* Node.js 18+

#### 1. Démarrer `item-service` (FastAPI)
```cmd
cd item-service
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
Swagger UI disponible sur : http://localhost:8000/docs

#### 2. Démarrer `notification-service` (Spring Boot)
```cmd
cd notification-service
.\mvnw.cmd spring-boot:run
```
Service disponible sur : http://localhost:8083

#### 3. Démarrer `api-gateway` (Spring Cloud Gateway)
```cmd
cd api-gateway
.\mvnw.cmd spring-boot:run
```
Gateway disponible sur : http://localhost:8080

#### 4. Démarrer le Frontend (React / Vite)
```cmd
cd frontend
npm install
npm run dev
```
Application accessible sur : http://localhost:5173

---

## 🔒 Sécurité & Bonnes Pratiques
* Mots de passe sécurisés avec un sel aléatoire via `bcrypt`.
* Sessions stateless basées sur des jetons `JWT (HS256)` avec expiration configurable.
* En-têtes CORS configurés de manière unique dans `api-gateway` pour éviter les conflits d'en-têtes doubles.
* Gestion des erreurs structurée (codes HTTP 400, 401, 404, 422, 500 clairs).
