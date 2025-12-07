import HeaderBox from '@/components/HeaderBox';
import Rightsidebar from '@/components/Rightsidebar';
import TotalBalanceBox from '@/components/TotalBalanceBox';
import React from 'react';

const Home = () => {
    const loggedIn = { firstName: 'Tim' , lastName: 'Woodson' , email: 'tim@example.com'}; // Example user data
    
    return (
        <section className="home">
            <div className="home-content">
                <header className="home-header">
                    <HeaderBox 
                        type="greeting" 
                        title="Good Morning, " 
                        user={loggedIn?.firstName || 'Guest'}
                        subtext="Here's what's happening with your accounts today."
                    />
                    <TotalBalanceBox 
                        accounts={[]}
                        totalBanks={1}
                        totalCurrentBalance={1234.56}

                    />
                </header>

                REVENT TRANSACTIONS

            </div>
            <Rightsidebar 
                user={loggedIn}
                transactions={[]}
                banks={[{currentBalance: 234.01},{currentBalance: 1000.55}]}
            />
        </section>
        
    );
}

export default Home;