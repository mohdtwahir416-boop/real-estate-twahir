"use client";

import { useState, useEffect } from "react";
import { Calculator, Percent, IndianRupee, Calendar } from "lucide-react";
import { formatPrice } from "@/lib/utils";

interface MortgageCalculatorProps {
  propertyPrice: number;
}

export default function MortgageCalculator({ propertyPrice }: MortgageCalculatorProps) {
  const [price, setPrice] = useState(propertyPrice);
  const [downPaymentPercent, setDownPaymentPercent] = useState(20);
  const [interestRate, setInterestRate] = useState(8.5);
  const [loanTermYears, setLoanTermYears] = useState(20);

  const [monthlyPayment, setMonthlyPayment] = useState(0);
  const [totalPayment, setTotalPayment] = useState(0);
  const [totalInterest, setTotalInterest] = useState(0);

  const downPaymentAmount = (price * downPaymentPercent) / 100;
  const loanAmount = price - downPaymentAmount;

  useEffect(() => {
    // EMI Calculation Formula: P * r * (1 + r)^n / ((1 + r)^n - 1)
    const monthlyRate = interestRate / 12 / 100;
    const numberOfPayments = loanTermYears * 12;

    if (monthlyRate === 0) {
      const emi = loanAmount / numberOfPayments;
      setMonthlyPayment(emi);
      setTotalPayment(loanAmount);
      setTotalInterest(0);
    } else {
      const emi = 
        (loanAmount * monthlyRate * Math.pow(1 + monthlyRate, numberOfPayments)) /
        (Math.pow(1 + monthlyRate, numberOfPayments) - 1);
      
      const total = emi * numberOfPayments;
      setMonthlyPayment(emi);
      setTotalPayment(total);
      setTotalInterest(total - loanAmount);
    }
  }, [price, downPaymentPercent, interestRate, loanTermYears]);

  return (
    <div className="card p-6 space-y-5">
      <h3 className="font-heading font-600 text-base text-gray-900 flex items-center gap-2">
        <Calculator className="w-5 h-5 text-primary-500" />
        Mortgage Calculator
      </h3>
      
      <div className="space-y-4">
        {/* Home Price */}
        <div>
          <label className="block text-xs text-gray-400 font-semibold mb-1">Property Price (₹)</label>
          <div className="relative">
            <IndianRupee className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
            <input
              type="number"
              value={price}
              onChange={(e) => setPrice(Number(e.target.value))}
              className="input pl-9"
              placeholder="Price"
            />
          </div>
        </div>

        {/* Down Payment Percent */}
        <div>
          <label className="block text-xs text-gray-400 font-semibold mb-1">
            Down Payment ({downPaymentPercent}% - {formatPrice(downPaymentAmount, "INR", true)})
          </label>
          <div className="relative">
            <Percent className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
            <input
              type="number"
              min="0"
              max="100"
              value={downPaymentPercent}
              onChange={(e) => setDownPaymentPercent(Math.min(100, Math.max(0, Number(e.target.value))))}
              className="input pl-9"
              placeholder="Down Payment %"
            />
          </div>
        </div>

        {/* Interest Rate */}
        <div>
          <label className="block text-xs text-gray-400 font-semibold mb-1">Interest Rate (%)</label>
          <div className="relative">
            <Percent className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
            <input
              type="number"
              step="0.1"
              value={interestRate}
              onChange={(e) => setInterestRate(Number(e.target.value))}
              className="input pl-9"
              placeholder="Interest Rate"
            />
          </div>
        </div>

        {/* Loan Term */}
        <div>
          <label className="block text-xs text-gray-400 font-semibold mb-1">Loan Term (Years)</label>
          <div className="relative">
            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
            <input
              type="number"
              value={loanTermYears}
              onChange={(e) => setLoanTermYears(Number(e.target.value))}
              className="input pl-9"
              placeholder="Years"
            />
          </div>
        </div>
      </div>

      {/* Results */}
      <div className="pt-4 border-t border-gray-100/10 space-y-3">
        <div className="flex justify-between items-center bg-[#0D0D0D] p-3 rounded-lg border border-gray-200/5">
          <span className="text-xs text-gray-400 font-medium">Estimated EMI</span>
          <span className="text-lg font-heading font-700 text-primary-500">
            {formatPrice(monthlyPayment, "INR", true)}/mo
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 text-center text-xs">
          <div className="bg-[#121212] p-2.5 rounded-lg border border-gray-200/5">
            <span className="text-gray-400 block mb-0.5">Principal Loan</span>
            <span className="font-semibold text-white">{formatPrice(loanAmount, "INR", true)}</span>
          </div>
          <div className="bg-[#121212] p-2.5 rounded-lg border border-gray-200/5">
            <span className="text-gray-400 block mb-0.5">Total Interest</span>
            <span className="font-semibold text-white">{formatPrice(totalInterest, "INR", true)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
