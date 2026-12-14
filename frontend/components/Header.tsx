import Link from "next/link";
import { cookies } from "next/headers";
import { fetchRecipeCuisines } from "@/lib/wordpress-api";
import { AUTH_SESSION_COOKIE_NAME } from "@/lib/auth-api";
import type { RecipeCuisine } from "@/types/recipe";
import { decodeEntities } from "@/lib/text";
import NavDropdown from "@/components/NavDropdown";
import HeaderSearch from "@/components/HeaderSearch";
import Image from "next/image";
function SearchIcon() {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      height="20"
      viewBox="0 0 24 24"
      width="20"
    >
      <path
        d="m21 21-4.35-4.35m2.1-5.4a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Z"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
      />
    </svg>
  );
}

function UserIcon() {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      height="20"
      viewBox="0 0 24 24"
      width="20"
    >
      <path
        d="M20 21a8 8 0 0 0-16 0m12-13a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
      />
    </svg>
  );
}

export default async function Header() {
  const sessionCookie = (await cookies()).get(AUTH_SESSION_COOKIE_NAME);
  const isAuthenticated = Boolean(sessionCookie?.value);
  let cuisineItems: RecipeCuisine[] = [];

  try {
    cuisineItems = await fetchRecipeCuisines();
  } catch (error) {
    console.error("Could not load header cuisines:", error);
  }

  return (
    <header>
      <nav aria-label="Main navigation">
       
        <Link href="/" className="logoFreshBitesRecipes">
      <Image
        src="/images/FreshBitesRecipesLogo.png"
        alt="Fresh Bites Recipes"
    width={180}
    height={60}
    priority
  />
</Link>
        <ul>
          <li>
            <Link href="/">Home</Link>
          </li>
          <li>
            <Link href="/recipes">Recipes</Link>
          </li>
          <NavDropdown label="Cuisine">
              <ul aria-label="Cuisine options">
              {cuisineItems.map((cuisine) => (
                <li key={cuisine.id}>
                  <Link href={`/cuisine/${cuisine.slug}`}>{decodeEntities(cuisine.name)}</Link>
                </li>
              ))}
            </ul>
          </NavDropdown>
          <li>
            <Link href="/about">About Us</Link>
          </li>
        </ul>

        <div>
          
            <HeaderSearch>
            <SearchIcon />
            <span className="sr-only">Search recipes</span>
            </HeaderSearch>
          

          {isAuthenticated ? (
            <Link href="/dashboard">
              <UserIcon />
              <span>Dashboard</span>
            </Link>
          ) : (
            <Link href="/login">
              <UserIcon />
              <span>Log in</span>
            </Link>
          )}
        </div>
      </nav>
    </header>
  );
}
