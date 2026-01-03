'use server'

import { ID } from "node-appwrite";
import { encryptId, extractCustomerIdFromUrl, parseStringify } from "../../../lib/utils";
import { createAdminClient, createSessionClient } from "../appwrite";
import { cookies } from "next/headers";
import { CountryCode, ProcessorTokenCreateRequest, ProcessorTokenCreateRequestProcessorEnum, Products } from "plaid";
import { plaidClient } from "@/lib/plaid";
import { revalidatePath } from "next/cache";
import { addFundingSource, createDwollaCustomer } from "./dwolla.actions";

const {
  APPWRITE_DATABASE_ID: DATABASE_ID,
  APPWRITE_USER_COLLECTION_ID: USER_COLLECTION_ID,
  APPWRITE_BANK_COLLECTION_ID: BANK_COLLECTION_ID,
} = process.env;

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

export const signUp = async ({password, ...userData}: SignUpParams) => {
    try {
        // Check environment variables
        const dbId = process.env.APPWRITE_DATABASE_ID!;
        const collectionId = process.env.APPWRITE_USER_COLLECTION_ID!;

		let newUserAccount;

        
        const { account, tablesDB } = await createAdminClient();

        newUserAccount = await account.create({
            userId: ID.unique(),
            email: userData.email,
            password: password,
            name: `${userData.firstName} ${userData.lastName}`
        });
		
		if (!newUserAccount) throw Error('Failed to create user account');

		const dwollaCustomerUrl = await createDwollaCustomer({
			...userData,
			type: 'personal',
		})

		if (!dwollaCustomerUrl) throw Error('Failed to create dwolla customer');

		const dwollaCustomerId = extractCustomerIdFromUrl(dwollaCustomerUrl);
		
        // Exclude sensitive data (ssn, password) from database storage
        // SSN is only sent to Dwolla and not stored for security reasons
        const { ssn, ...safeUserData } = userData;
        
        // Note: Make sure these attributes exist in your Appwrite collection schema:
        // - userId (string)
        // - dwollaCustomerUrl (string)
        // - dwollaCustomerId (string)
        const documentData = {
            ...safeUserData,
            userId: newUserAccount.$id,
            dwollaCustomerUrl: dwollaCustomerUrl,
            dwollaCustomerId: dwollaCustomerId,
        };

        const newUser = await tablesDB.createRow({
            databaseId: dbId,
            tableId: collectionId,
            rowId: ID.unique(),
            data: documentData
        });

        const session = await account.createEmailPasswordSession({
            email: userData.email,
            password: password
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
export const createLinkToken = async (user: User) => {
  const tokenParams = {
    user: {
      client_user_id: user.userId
    },
    client_name: user.firstName + ' ' + user.lastName,
    products: ['auth'] as Products[],
    language: 'en',
    country_codes: ['US'] as CountryCode[],
  }
  try {
    const response = await plaidClient.linkTokenCreate(tokenParams);
    return parseStringify({link_token: response.data.link_token});
  } catch (error) {
    console.error('Error creating link token:', error);
    throw error;
  }
}
export const createBankAccount = async ({accessToken, userId, accountId, bankId, fundingSourceUrl, sharableId}: createBankAccountProps) => {
  try {
    const {tablesDB} = await createAdminClient();

    const bankAccount = await tablesDB.createRow({
      databaseId: DATABASE_ID as string,
      tableId: BANK_COLLECTION_ID as string,
      rowId: ID.unique(),
      data: {
        accessToken: accessToken,
        userId: userId,
        accountId: accountId,
        bankId: bankId,
        fundingSourceUrl: fundingSourceUrl,
        sharableId: sharableId,
      }
    });
    return parseStringify(bankAccount);
  } catch (error) {
    console.error('Error creating bank account:', error);
    throw error;
  }
}
export const exchangePublicToken = async  ({publicToken, user}: exchangePublicTokenProps) => {
  try {
    const response = await plaidClient.itemPublicTokenExchange({public_token: publicToken});
    const accesssToken = response.data.access_token;
    const itemId = response.data.item_id;

    const accountsResponse = await plaidClient.accountsGet({access_token: accesssToken});
    const accountData = accountsResponse.data.accounts[0];

    const request: ProcessorTokenCreateRequest = {
      access_token: accesssToken,
      account_id: accountData.account_id,
      processor: 'dwolla' as ProcessorTokenCreateRequestProcessorEnum,
    };
    const processorTokenResponse = await plaidClient.processorTokenCreate(request);
    const processorToken = processorTokenResponse.data.processor_token;

    const fundingSourceURL = await addFundingSource({
        dwollaCustomerId: user.dwollaCustomerId,
        processorToken: processorToken,
        bankName: accountData.name,
    });

    if (!fundingSourceURL) throw Error('Failed to create funding source');

    await createBankAccount({
        accessToken: accesssToken,
        userId: user.$id,
        accountId: accountData.id,
        bankId: accountData.institution_id,
        fundingSourceUrl: fundingSourceURL,
        sharableId: encryptId(accountData.account_id),
    });
    
    revalidatePath('/');


    
    return parseStringify({publicTokenExchange: "complete"});
  } catch (error) {
    console.error('Error exchanging public token:', error);
    throw error;
  }

}
