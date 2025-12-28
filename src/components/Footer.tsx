import React from 'react'
import { logoutAccount } from '@/lib/actions/user.actions'
import { redirect, useRouter } from 'next/navigation';
import { Button } from './ui/button';
const Footer = async ({user, type="desktop"}: FooterProps) => {
    const router = useRouter();
    const handleLogout = async () => {
        const { success } = await logoutAccount();
        if (success) {
            router.push('/sign-in');
        }
    }
    return (
        <footer className="footer">
            <div className={type === "desktop" ? "footer_name" : "footer_name-mobile"}>
                <p className="text-xl font-bold text-gray-700">
                    {user?.firstName?.[0] || 'T'}
                </p>
            </div>

            <div className={type === "desktop" ? "footer_email" : "footer_email-mobile"}>
                <h1 className="text-xl font-bold text-gray-700">
                    {user?.name || 'Test User'}
                </h1>
                <p className="text-14 truncate font-normal text-gray-600">
                    {user?.email || 'test@example.com'}
                </p>
            </div> 
            <div className="footer_image" onClick={handleLogout}>
                <img src="/icons/logout.svg" width={40} height={40} alt="logout" />
            </div>
        </footer>
    )
}

export default Footer;