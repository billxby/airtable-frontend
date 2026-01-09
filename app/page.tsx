'use client';

import { useEffect, useState } from 'react';

interface AirtableRecord {
  id: string;
  fields: Record<string, any>;
  createdTime: string;
}

interface AirtableResponse {
  records: AirtableRecord[];
  offset?: string;
}

interface TransactionRecord extends AirtableRecord {
  fields: {
    'Transaction ID'?: string;
    'Club'?: string;
    'Account'?: string;
    'Transaction Type'?: string;
    'Amount'?: number;
    'Date'?: string;
    'Receipt'?: string;
    'Reason'?: string;
    'E-Transfer Email'?: string;
    'Cheque Name'?: string;
    'Status'?: string;
    'Club Name'?: string;
    'Reimbursement'?: string;
    'Link to Grant Request'?: string;
    'Created By'?: string;
    'Congress Comment'?: string;
  };
}

export default function Home() {
  const [records, setRecords] = useState<AirtableRecord[]>([]);
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [transactionsLoading, setTransactionsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [selectedClub, setSelectedClub] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [rememberMe, setRememberMe] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await fetch('/api/airtable');
        if (!response.ok) {
          throw new Error('Failed to fetch data');
        }
        const data: AirtableResponse = await response.json();
        setRecords(data.records);

        // Check for remembered credentials
        const rememberedClub = localStorage.getItem('rememberedClub');
        const rememberedPassword = localStorage.getItem('rememberedPassword');
        if (rememberedClub && rememberedPassword) {
          setSelectedClub(rememberedClub);
          setPassword(rememberedPassword);
          setRememberMe(true);
          // Auto-login with remembered credentials
          const record = data.records.find(
            (r) => r.fields['Club Name'] === rememberedClub
          );
          if (record && record.fields['Password'] === rememberedPassword) {
            setIsLoggedIn(true);
          }
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);

    const record = records.find(
      (r) => r.fields['Club Name'] === selectedClub
    );

    if (!record) {
      setLoginError('Club not found');
      return;
    }

    if (record.fields['Password'] !== password) {
      setLoginError('Incorrect password');
      return;
    }

    setIsLoggedIn(true);

    if (rememberMe) {
      localStorage.setItem('rememberedClub', selectedClub);
      localStorage.setItem('rememberedPassword', password);
    } else {
      localStorage.removeItem('rememberedClub');
      localStorage.removeItem('rememberedPassword');
    }

    // Fetch transactions for the logged-in club
    fetchTransactions(selectedClub);
  };

  const fetchTransactions = async (clubName: string) => {
    setTransactionsLoading(true);
    try {
      const apiKey = process.env.NEXT_PUBLIC_AIRTABLE_API_KEY;
      const baseId = process.env.NEXT_PUBLIC_AIRTABLE_BASE_ID;
      const transactionsTableId = 'tblfipE0hwpQLReut';

      if (!apiKey || !baseId) {
        throw new Error('Missing Airtable configuration');
      }

      const url = new URL(
        `https://api.airtable.com/v0/${baseId}/${transactionsTableId}`
      );
      url.searchParams.append('filterByFormula', `{Club Name} = "${clubName.replace(/"/g, '\\"')}"`);

      const response = await fetch(url.toString(), {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error?.message || 'Failed to fetch transactions');
      }

      const data = await response.json();
      setTransactions(data.records || []);
    } catch (err) {
      console.error('Error fetching transactions:', err);
      setTransactions([]);
    } finally {
      setTransactionsLoading(false);
    }
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setSelectedClub('');
    setPassword('');
    setLoginError(null);
    setTransactions([]);
    localStorage.removeItem('rememberedClub');
    localStorage.removeItem('rememberedPassword');
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-50 font-sans dark:bg-black">
        <div className="text-center">
          <p className="text-lg text-zinc-600 dark:text-zinc-400">Loading data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-50 font-sans dark:bg-black">
        <div className="text-center">
          <p className="text-lg text-red-600">Error: {error}</p>
        </div>
      </div>
    );
  }

  if (isLoggedIn) {
    const grantTransactions = transactions.filter(
      (t) => t.fields['Account'] === 'Grant'
    );
    const fundraisingTransactions = transactions.filter(
      (t) => t.fields['Account'] === 'Fundraising'
    );

    return (
      <div className="min-h-screen bg-zinc-50 font-sans dark:bg-black py-8 px-4">
        <main className="max-w-7xl mx-auto">
          <div className="flex justify-between items-center mb-8">
            <h1 className="text-3xl font-semibold text-black dark:text-zinc-50">
              {selectedClub}
            </h1>
            <button
              onClick={handleLogout}
              className="bg-red-600 hover:bg-red-700 text-white font-semibold py-2 px-6 rounded-lg transition-colors"
            >
              Sign Out
            </button>
          </div>

          {transactionsLoading ? (
            <div className="text-center py-8">
              <p className="text-lg text-zinc-600 dark:text-zinc-400">
                Loading transactions...
              </p>
            </div>
          ) : (
            <>
              {/* Grant Transactions */}
              <div className="mb-12">
                <h2 className="text-2xl font-semibold text-black dark:text-zinc-50 mb-4">
                  Grant Account Transactions
                </h2>
                {grantTransactions.length === 0 ? (
                  <div className="bg-white dark:bg-zinc-900 rounded-lg shadow p-6 text-center">
                    <p className="text-zinc-600 dark:text-zinc-400">
                      No grant transactions found
                    </p>
                  </div>
                ) : (
                  <TransactionTable transactions={grantTransactions} />
                )}
              </div>

              {/* Fundraising Transactions */}
              <div>
                <h2 className="text-2xl font-semibold text-black dark:text-zinc-50 mb-4">
                  Fundraising Account Transactions
                </h2>
                {fundraisingTransactions.length === 0 ? (
                  <div className="bg-white dark:bg-zinc-900 rounded-lg shadow p-6 text-center">
                    <p className="text-zinc-600 dark:text-zinc-400">
                      No fundraising transactions found
                    </p>
                  </div>
                ) : (
                  <TransactionTable transactions={fundraisingTransactions} />
                )}
              </div>
            </>
          )}
        </main>
      </div>
    );
  }

  const clubNames = records
    .map((r) => r.fields['Club Name'])
    .filter((name): name is string => typeof name === 'string')
    .sort();

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 font-sans dark:bg-black">
      <div className="bg-white dark:bg-zinc-900 rounded-lg shadow p-8 max-w-md w-full">
        <h1 className="text-3xl font-semibold text-black dark:text-zinc-50 mb-6 text-center">
          Club Login
        </h1>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
              Select Club
            </label>
            <select
              value={selectedClub}
              onChange={(e) => setSelectedClub(e.target.value)}
              className="w-full px-4 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-800 text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            >
              <option value="">Choose a club...</option>
              {clubNames.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-800 text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>

          <div className="flex items-center">
            <input
              type="checkbox"
              id="rememberMe"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="w-4 h-4 text-blue-600 rounded"
            />
            <label
              htmlFor="rememberMe"
              className="ml-2 text-sm text-zinc-700 dark:text-zinc-300"
            >
              Remember me
            </label>
          </div>

          {loginError && (
            <div className="p-3 bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-200 rounded-lg text-sm">
              {loginError}
            </div>
          )}

          <button
            type="submit"
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-lg transition-colors"
          >
            Sign In
          </button>
        </form>
      </div>
    </div>
  );
}

function TransactionTable({
  transactions,
}: {
  transactions: TransactionRecord[];
}) {
  return (
    <div className="overflow-x-auto bg-white dark:bg-zinc-900 rounded-lg shadow">
      <table className="min-w-full text-sm">
        <thead className="bg-zinc-100 dark:bg-zinc-800 border-b border-zinc-200 dark:border-zinc-700">
          <tr>
            <th className="px-4 py-3 text-left font-semibold text-zinc-900 dark:text-zinc-50 whitespace-nowrap">
              Transaction ID
            </th>
            <th className="px-4 py-3 text-left font-semibold text-zinc-900 dark:text-zinc-50 whitespace-nowrap">
              Type
            </th>
            <th className="px-4 py-3 text-left font-semibold text-zinc-900 dark:text-zinc-50 whitespace-nowrap">
              Amount
            </th>
            <th className="px-4 py-3 text-left font-semibold text-zinc-900 dark:text-zinc-50 whitespace-nowrap">
              Date
            </th>
            <th className="px-4 py-3 text-left font-semibold text-zinc-900 dark:text-zinc-50 whitespace-nowrap">
              Reason
            </th>
            <th className="px-4 py-3 text-left font-semibold text-zinc-900 dark:text-zinc-50 whitespace-nowrap">
              Status
            </th>
            <th className="px-4 py-3 text-left font-semibold text-zinc-900 dark:text-zinc-50 whitespace-nowrap">
              Congress Comment
            </th>
          </tr>
        </thead>
        <tbody>
          {transactions.map((transaction, rowIndex) => (
            <tr
              key={transaction.id}
              className={`border-b border-zinc-200 dark:border-zinc-700 ${
                rowIndex % 2 === 0
                  ? 'bg-white dark:bg-zinc-900'
                  : 'bg-zinc-50 dark:bg-zinc-800'
              } hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors`}
            >
              <td className="px-4 py-3 text-zinc-700 dark:text-zinc-300 font-mono text-xs">
                {transaction.fields['Transaction ID'] || '-'}
              </td>
              <td className="px-4 py-3">
                <TransactionTypeTag
                  type={transaction.fields['Transaction Type']}
                />
              </td>
              <td className="px-4 py-3 text-zinc-700 dark:text-zinc-300 font-semibold">
                ${transaction.fields['Amount']?.toFixed(2) || '0.00'}
              </td>
              <td className="px-4 py-3 text-zinc-700 dark:text-zinc-300 whitespace-nowrap">
                {transaction.fields['Date'] || '-'}
              </td>
              <td className="px-4 py-3 text-zinc-700 dark:text-zinc-300 max-w-xs truncate">
                {transaction.fields['Reason'] || '-'}
              </td>
              <td className="px-4 py-3">
                <StatusTag status={transaction.fields['Status']} />
              </td>
              <td className="px-4 py-3 text-zinc-700 dark:text-zinc-300 text-xs max-w-sm">
                {transaction.fields['Congress Comment'] || '-'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TransactionTypeTag({ type }: { type?: string }) {
  let bgColor = 'bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-gray-100';
  let label = type || 'Unknown';

  if (type === 'Expense') {
    bgColor = 'bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-200';
  } else if (type === 'Revenue') {
    bgColor = 'bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-200';
  }

  return (
    <span
      className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${bgColor}`}
    >
      {label}
    </span>
  );
}

function StatusTag({ status }: { status?: string }) {
  let bgColor = 'bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-gray-100';

  if (status === 'Pending') {
    bgColor = 'bg-yellow-100 dark:bg-yellow-900 text-yellow-700 dark:text-yellow-200';
  } else if (status === 'Approved') {
    bgColor = 'bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-200';
  } else if (status === 'Rejected') {
    bgColor = 'bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-200';
  }

  return (
    <span
      className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${bgColor}`}
    >
      {status || 'Unknown'}
    </span>
  );
}
