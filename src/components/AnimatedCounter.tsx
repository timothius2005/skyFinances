"use client"

import React from 'react'
import CountUp from 'react-countup';

const AnimatedCounter = ({amount}: {amount: number}) => {
    return (
        <div className='w-full'>
           <CountUp 
            end={amount} 
            duration={1} 
            separator="," 
            prefix="$" 
            decimals={2} />
        </div>
    )
}
export default AnimatedCounter;