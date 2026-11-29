import { useState } from 'react';
import { Download } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { BILLING_DATA } from '../../data/billing';
import { resolveModuleDataMode } from '../../utils/appMode';

export default function Billing() {
  const { appMode, authError } = useAuth();
  const dataMode = resolveModuleDataMode(appMode);
  const isDemoMode = dataMode === 'demo';
  const [billingCycle, setBillingCycle] = useState<'Monthly' | 'Yearly'>('Monthly');

  const plans = [
    { name: 'Starter', price: billingCycle === 'Monthly' ? '$19' : '$190' },
    { name: 'Professional', price: billingCycle === 'Monthly' ? '$49' : '$490' },
    { name: 'Business', price: billingCycle === 'Monthly' ? '$99' : '$990' },
  ];

  return (
    <div className="space-y-8">
      <div>
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-2xl font-bold text-slate-900">Plan & Billing</h1>
          <span
            className={`rounded-md border px-2 py-0.5 text-xs font-medium ${
              isDemoMode
                ? 'border-amber-200 bg-amber-50 text-amber-800'
                : 'border-emerald-200 bg-emerald-50 text-emerald-700'
            }`}
          >
            {isDemoMode ? 'Demo Mode' : 'Supabase Connected'}
          </span>
        </div>
        <p className="text-slate-600">
          Manage your subscription, usage, and payments.
        </p>
      </div>

      {isDemoMode ? (
        <>
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900">
            Demo mode active: displaying sample subscription plan and invoice history.
          </div>

          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div>
              <h3 className="font-semibold text-slate-900">
                Current Plan: {BILLING_DATA.plan}
              </h3>
              <p className="text-sm text-slate-500">
                Status: {BILLING_DATA.status} | Next renewal:{' '}
                {BILLING_DATA.nextRenewal}
              </p>
            </div>
            <button
              type="button"
              className="rounded-lg bg-[#C7A15A] px-4 py-2 font-medium text-white hover:bg-[#b08c4e]"
            >
              Upgrade Plan
            </button>
          </div>

          <div className="flex justify-center gap-2">
            <button
              type="button"
              onClick={() => setBillingCycle('Monthly')}
              className={`rounded-lg px-4 py-2 ${
                billingCycle === 'Monthly'
                  ? 'bg-[#171717] text-white'
                  : 'border bg-white'
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setBillingCycle('Yearly')}
              className={`rounded-lg px-4 py-2 ${
                billingCycle === 'Yearly'
                  ? 'bg-[#171717] text-white'
                  : 'border bg-white'
              }`}
            >
              Yearly
            </button>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {plans.map((p) => (
              <div
                key={p.name}
                className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <h3 className="text-xl font-bold">{p.name}</h3>
                <p className="my-4 text-3xl font-bold">
                  {p.price}
                  <span className="text-sm text-slate-500">
                    /{billingCycle === 'Monthly' ? 'mo' : 'yr'}
                  </span>
                </p>
                <button
                  type="button"
                  className="w-full rounded-lg border border-[#C7A15A] py-2 font-medium text-[#C7A15A] hover:bg-[#C7A15A] hover:text-white"
                >
                  Select Plan
                </button>
              </div>
            ))}
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="mb-4 font-semibold text-slate-900">Billing History</h3>
            <table className="w-full text-sm">
              <thead className="border-b text-slate-500">
                <tr>
                  <th className="pb-3 text-left">Invoice</th>
                  <th className="pb-3">Date</th>
                  <th className="pb-3">Amount</th>
                  <th className="pb-3"></th>
                </tr>
              </thead>
              <tbody>
                {BILLING_DATA.invoices.map((i) => (
                  <tr key={i.id} className="border-b">
                    <td className="py-4">{i.id}</td>
                    <td className="py-4 text-center">{i.date}</td>
                    <td className="py-4 text-center">{i.amount}</td>
                    <td className="py-4 text-right">
                      <button type="button" className="text-[#C7A15A]">
                        <Download size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : dataMode === 'loading' ? (
        <div className="h-40 animate-pulse rounded-xl border border-slate-200 bg-white" />
      ) : dataMode === 'unauthenticated' ? (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800"
        >
          <p className="font-semibold">Authentication required</p>
          <p className="mt-1">
            {authError || 'Please sign in to inspect billing status for your workspace.'}
          </p>
          <Link
            to="/signin"
            className="mt-4 inline-block rounded-lg bg-[#171717] px-4 py-2 text-xs font-medium text-white hover:bg-slate-800"
          >
            Sign in
          </Link>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h3 className="text-base font-semibold text-slate-900">
            Live billing provider is not connected yet
          </h3>
          <p className="mx-auto mt-1 max-w-lg text-sm text-slate-500">
            No active subscription or invoice records are synced for this workspace in Live Mode. Connect a billing provider to manage subscriptions and invoices.
          </p>
        </div>
      )}
    </div>
  );
}
