import React, { useEffect, useRef } from 'react';
import Chart from 'chart.js/auto';

export function SalesChart({ sales }) {
  const canvasRef = useRef(null);
  const chartRef = useRef(null);

  useEffect(() => {
    const ctx = canvasRef.current.getContext('2d');
    const gradient = ctx.createLinearGradient(0, 0, 0, 220);
    gradient.addColorStop(0, 'rgba(234, 179, 8, 0.35)');
    gradient.addColorStop(1, 'rgba(234, 179, 8, 0.0)');
    const chart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: [],
        datasets: [{
          label: 'المبيعات (ج.م)', data: [], borderColor: '#ca8a04', backgroundColor: gradient,
          borderWidth: 2, fill: true, tension: 0.1, pointBackgroundColor: '#eab308',
          pointBorderColor: '#1e293b', pointRadius: 4,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { display: false }, ticks: { font: { family: 'Cairo', size: 11 }, color: '#64748b' } },
          y: {
            beginAtZero: true,
            grid: { color: '#f1f5f9' },
            ticks: { font: { family: 'Cairo', size: 11 }, color: '#64748b', callback: value => value === 0 ? '0' : (value / 1000) + ' ك' },
          },
        },
      },
    });
    chartRef.current = chart;
    return () => {
      chart.destroy();
      chartRef.current = null;
    };
  }, []);

  useEffect(() => {
    const chart = chartRef.current;
    chart.data.labels = [...sales.labels];
    chart.data.datasets[0].data = [...sales.data];
    chart.update();
  }, [sales]);

  return <canvas ref={canvasRef} id="salesChart" />;
}
