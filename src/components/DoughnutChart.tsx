"use client"

import React from "react";
import {Chart as ChartJS, ArcElement, Tooltip, Legend} from 'chart.js';
import { Doughnut } from "react-chartjs-2";

ChartJS.register(ArcElement, Tooltip, Legend);

const DoughnutChart = ({accounts} : DoughnutChartProps) => {
    const data = {
        datasets:[
            {
                label: "banks",
                data: [5000, 800, 2250],
                backgroundColor: ["red", "blue", "green"]
            }
        ],
        labels: ["Joint Checking", "Personal Checking", "Joint Savings"]
    }
  
    return (
    <Doughnut 
        data={data}
        options={{
            cutout: '60%',
            plugins:{
                legend:{ display: false}
            }
        }} 
    />
  );
};

export default DoughnutChart;