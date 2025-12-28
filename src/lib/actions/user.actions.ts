'use server'

import { ID } from "node-appwrite";
import { parseStringify } from "../../../lib/utils";
import { createAdminClient, createSessionClient } from "../appwrite";
import { cookies } from "next/headers";

export const signIn = async ({ email, password }: signInProps) => {
    try {
        const { account } = await createAdminClient();
        const response = await account.createEmailPasswordSession({
            email,
            password
        });

        (await cookies()).set("appwrite-session", response.secret, {
            path: "/",
            httpOnly: true,
            sameSite: "strict",
            secure: true,
        });
        return parseStringify(response);
    } catch (error) {
        console.error('Error signing in:', error);
        throw error; // Re-throw so AuthForm can handle it
    }
  }

export const signUp = async (userData: SignUpParams) => {
    try {
        // Check environment variables
        const dbId = process.env.APPWRITE_DATABASE_ID;
        const collectionId = process.env.APPWRITE_USER_COLLECTION_ID;

        if (!dbId || !collectionId) {
            throw new Error('Missing required environment variables: APPWRITE_DATABASE_ID or APPWRITE_USER_COLLECTION_ID');
        }

        const { account, database } = await createAdminClient();

        const newUserAccount = await account.create({
            userId: ID.unique(),
            email: userData.email,
            password: userData.password,
            name: `${userData.firstName} ${userData.lastName}`
        });

        const documentData = {
            ...userData,
            userId: newUserAccount.$id,
            dwollaCustomerUrl: '',
            dwollaCustomerId: '',
        };

        const newUser = await database.createDocument({
            databaseId: dbId,
            collectionId: collectionId,
            documentId: ID.unique(),
            data: documentData
        });

        const session = await account.createEmailPasswordSession({
            email: userData.email,
            password: userData.password
        });

        (await cookies()).set("appwrite-session", session.secret, {
            path: "/",
            httpOnly: true,
            sameSite: "strict",
            secure: true,
        });
        return parseStringify(newUser);

    } catch (error: any) {
        console.error('=== SIGN UP ERROR ===');
        console.error('Error type:', error?.constructor?.name);
        console.error('Error message:', error instanceof Error ? error.message : String(error));
        console.error('Full error:', error);
        
        if (error instanceof Error) {
            console.error('Error stack:', error.stack);
        }
        
        throw error; // Re-throw so AuthForm can handle it
    }
}

export async function getLoggedInUser() {
  try {
    // Check if session cookie exists before trying to create session client
    const cookieStore = await cookies();
    const session = cookieStore.get("appwrite-session");
    
    if (!session || !session.value) {
      console.log('No session found - user not logged in');
      return null;
    }

    console.log('Getting logged in user...');
    const { account } = await createSessionClient();
    const result = await account.get();
    console.log('Logged in user retrieved:', {
      userId: result.$id,
      email: result.email,
    });
    return parseStringify(result);
  } catch (error) {
    console.log('Error getting logged in user:', error)
    return null;
  }
}

export const logoutAccount = async () => {
  try {
    // Check if session exists before trying to create session client
    const cookieStore = await cookies();
    const session = cookieStore.get("appwrite-session");
    
    // If session exists, delete it from Appwrite
    if (session && session.value) {
      const { account } = await createSessionClient();
      await account.deleteSessions();
    }
    
    // Always delete the cookie, even if no session was found
    cookieStore.delete("appwrite-session");
    return { success: true };
  } catch (error) {
    console.log('Error logging out:', error)
    // Even if there's an error, try to delete the cookie
    try {
      (await cookies()).delete("appwrite-session");
    } catch (cookieError) {
      // Ignore cookie deletion errors
    }
    return { success: false };
  }
}