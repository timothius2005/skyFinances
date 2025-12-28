'use client'

import Link from "next/link";
import Image from "next/image";
import React from "react";
import { sidebarLinks } from "../../constants";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import Footer from "./Footer";

const Sidebar = ({user}: SiderbarProps) =>{
    const pathname = usePathname();

    return(
        <section className="sidebar">
            <nav className="flex flex-col gap-4">
                <Link href="/" className="mb-12 cursor-pointer flex items-center gap-2">
                    <Image 
                        src="/icons/logo.svg" 
                        alt="Sky Logo" 
                        width={60} 
                        height={60}
                        className="w-6 h-6 xl:w-14 xl:h-14 object-contain"
                     />
                     <h1 className="sidebar-logo">Sky</h1>
                </Link>
                
                {sidebarLinks.map((item) => {
                    const isActive = pathname === item.route || pathname.startsWith(`${item.route}/`)

                    return (
                        <Link 
                            href={item.route} 
                            key={item.label}
                            className={cn(
                                'sidebar-link',
                                isActive && 'bg-bank-gradient text-white'
                            )}
                            style={isActive ? { 
                                backgroundImage: 'linear-gradient(90deg, #0179FE 0%, #4893FF 100%)' 
                            } : undefined}
                        >
                        <div className="relative size-24">
                            <Image 
                                src={item.imgURL}
                                alt={item.label}
                                width={36}
                                height={36}
                                className={cn({'brightness-[3] invert-0': isActive})}
                            />
                        </div>
                        <p className={cn("sidebar-label", { "!text-white": isActive })}>
                            {item.label}
                        </p>
                        </Link>
                    )
                })}
                user
            </nav>
            <Footer user={user} type="desktop" />
        </section>
    )
}

export default Sidebar;