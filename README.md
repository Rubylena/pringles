# Pringles - Abbey Assessment

A full-stack Pringleslication built with Next.js, TypeScript, PostgreSQL, and NextAuth.js. This application demonstrates authentication, user accounts, and relationship management (friends/followers system).

## Features

- ✅ **Authentication**: Login/Logout with session handling using NextAuth.js
- ✅ **User Accounts**: Store and retrieve user-specific account information (bio, location, website, avatar)
- ✅ **Relationships**: Friend/follower system with request management (send, accept, reject, remove)

## Tech Stack

- **Frontend**: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS
- **Backend**: Next.js API Routes, NextAuth.js v5
- **Database**: MySQL with Prisma ORM
- **Authentication**: NextAuth.js with Credentials Provider

## Prerequisites

- Node.js 18+ and npm
- MySQL database (local or cloud)

## Setup Instructions

### 1. Clone the Repository

```bash
git clone <your-repo-url>
cd abbey-assessment
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Set Up Environment Variables

Create a `.env` file in the root directory:

```env
# Database
DATABASE_URL="mysql://user:password@localhost:3306/abbey_assessment"

# NextAuth
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-secret-key-here-change-in-production"
```

**Important**:

- Replace `user`, `password`, and `localhost:3306` with your MySQL credentials
- Default MySQL port is `3306`
- Generate a secure `NEXTAUTH_SECRET` (you can use: `openssl rand -base64 32`)

### 4. Set Up the Database

```bash
# Generate Prisma Client (required before first run)
npm run prisma:generate

# Run database migrations
npm run migrate

# (Optional) Open Prisma Studio to view your database
npx prisma studio
```

**Note**: This project uses Prisma 7 with MySQL, which requires:

- Database URL in `prisma.config.ts` (already configured)
- Schema file at `prisma/schema.prisma` with MySQL provider (without datasource URL)
- Prisma Client will be generated to `src/generated/prisma/client`

### 5. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project Structure

```
abbey-assessment/
├── app/
│   ├── api/
│   │   ├── auth/
│   │   │   ├── [...nextauth]/route.ts    # NextAuth handlers
│   │   │   └── register/route.ts         # User registration
│   │   ├── accounts/route.ts              # Account CRUD operations
│   │   ├── relationships/
│   │   │   ├── route.ts                  # List/create relationships
│   │   │   └── [id]/route.ts             # Update/delete relationships
│   │   └── users/search/route.ts         # User search
│   ├── components/
│   │   ├── Navbar.tsx                    # Navigation component
│   │   └── SessionProvider.tsx           # NextAuth session provider
│   ├── lib/
│   │   ├── auth.ts                       # NextAuth configuration
│   │   └── prisma.ts                     # Prisma client
│   ├── types/
│   │   └── next-auth.d.ts                # NextAuth type definitions
│   ├── dashboard/page.tsx                # Dashboard page
│   ├── friends/page.tsx                  # Friends/relationships page
│   ├── login/page.tsx                    # Login page
│   ├── profile/page.tsx                   # Profile settings page
│   ├── register/page.tsx                 # Registration page
│   └── page.tsx                          # Home page
├── prisma/
│   └── schema.prisma                     # Database schema
└── public/                               # Static assets
```

## API Endpoints

### Authentication

- `POST /api/auth/register` - Register a new user
- `POST /api/auth/[...nextauth]` - NextAuth endpoints (sign in, sign out, session)

### Accounts

- `GET /api/accounts` - Get current user's account
- `PUT /api/accounts` - Update current user's account

### Relationships

- `GET /api/relationships?type=all|accepted|sent|received` - Get relationships
- `POST /api/relationships` - Send a friend request
- `PUT /api/relationships/[id]` - Update relationship status
- `DELETE /api/relationships/[id]` - Delete a relationship

### Users

- `GET /api/users/search?q=query` - Search users

## Database Schema

### User

- `id` (String, CUID)
- `email` (String, unique)
- `password` (String, hashed)
- `name` (String, optional)
- `createdAt`, `updatedAt`

### Account

- `id` (String, CUID)
- `userId` (String, foreign key to User)
- `bio` (String, optional)
- `location` (String, optional)
- `website` (String, optional)
- `avatar` (String, optional)
- `metadata` (JSON, optional)
- `createdAt`, `updatedAt`

### Relationship

- `id` (String, CUID)
- `requesterId` (String, foreign key to User)
- `addresseeId` (String, foreign key to User)
- `status` (Enum: PENDING, ACCEPTED, BLOCKED)
- `createdAt`, `updatedAt`

## Testing the Application

### Frontend Testing (Browser)

1. **Register a new user**:

   - Navigate to `/register`
   - Fill in email, password, and optional name
   - Submit the form

2. **Login**:

   - Navigate to `/login`
   - Enter your credentials
   - You'll be redirected to `/dashboard`

3. **Update Profile**:

   - Navigate to `/profile`
   - Update bio, location, website, or avatar URL
   - Save changes

4. **Manage Friends**:
   - Navigate to `/friends`
   - Search for users by email or name
   - Send friend requests
   - Accept/reject incoming requests
   - View all relationships in different tabs

### Backend Testing (Postman/API Client)

1. **Register User**:

   ```
   POST http://localhost:3000/api/auth/register
   Content-Type: application/json

   {
     "email": "test@example.com",
     "password": "password123",
     "name": "Test User"
   }
   ```

2. **Get Account** (requires authentication):

   ```
   GET http://localhost:3000/api/accounts
   Cookie: next-auth.session-token=<your-session-token>
   ```

3. **Update Account**:

   ```
   PUT http://localhost:3000/api/accounts
   Content-Type: application/json
   Cookie: next-auth.session-token=<your-session-token>

   {
     "bio": "This is my bio",
     "location": "New York, NY",
     "website": "https://example.com"
   }
   ```

4. **Search Users**:

   ```
   GET http://localhost:3000/api/users/search?q=test
   Cookie: next-auth.session-token=<your-session-token>
   ```

5. **Send Friend Request**:

   ```
   POST http://localhost:3000/api/relationships
   Content-Type: application/json
   Cookie: next-auth.session-token=<your-session-token>

   {
     "addresseeId": "user-id-here"
   }
   ```

6. **Get Relationships**:

   ```
   GET http://localhost:3000/api/relationships?type=all
   Cookie: next-auth.session-token=<your-session-token>
   ```

7. **Accept Friend Request**:

   ```
   PUT http://localhost:3000/api/relationships/<relationship-id>
   Content-Type: application/json
   Cookie: next-auth.session-token=<your-session-token>

   {
     "status": "ACCEPTED"
   }
   ```

## Production Deployment

### Environment Variables for Production

Make sure to set these environment variables in your hosting platform:

- `DATABASE_URL` - Your production PostgreSQL connection string
- `NEXTAUTH_URL` - Your production URL (e.g., `https://yourdomain.com`)
- `NEXTAUTH_SECRET` - A secure random string

### Build for Production

```bash
npm run build
npm start
```

### Recommended Hosting

- **Frontend/Backend**: Vercel (recommended for Next.js)
- **Database**:
  - PlanetScale (free MySQL)
  - Railway
  - AWS RDS (MySQL)
  - Google Cloud SQL (MySQL)
  - Local MySQL installation

## Notes

- Passwords are hashed using bcryptjs
- Sessions are managed using JWT tokens
- The application uses Prisma for type-safe database access
- All API routes are protected and require authentication (except registration)
- The UI is responsive and supports dark mode

## License

This project was created for assessment purposes.
