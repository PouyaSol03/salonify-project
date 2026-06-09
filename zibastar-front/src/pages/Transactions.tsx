/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState } from 'react'
import CustomerPageHeader from '../components/CustomerPageHeader'
import {
  ArrowCircleDownIcon,
  ArrowCircleUpIcon,
  CheckCircleIcon,
  ScanIcon,
  XCircleIcon,
} from '../components/CustomerIcons'
import { getPayments } from '../lib/api'
import { formatPrice, formatTimestampToJalali } from '../lib/utils'

interface Transaction {
  id: number
  salon: string
  amount: string
  date: string
  orderCode: string
  serviceCount: string
  status: 'success' | 'failed'
}

function TransactionDetails({ orderCode }: Pick<Transaction, 'orderCode'>) {
  return (
    <div className="space-y-3 pb-3 pt-2 text-[13px] text-[#495057] text-right">
      <p className="flex items-center gap-2">
        <ScanIcon className="text-[#767676]" size={17} />
        <span>کد سفارش: </span>
        <span className="text-[#0055AF]" dir="ltr">{orderCode}</span>
      </p>
    </div>
  )
}

export default function Transactions() {
  const [openId, setOpenId] = useState<number | null>(null)
  const [txs, setTxs] = useState<Transaction[]>([])

  useEffect(() => {
    const loadTransactions = async () => {
      try {
        const apiPayments = await getPayments()
        const formattedApi: Transaction[] = apiPayments.map((p: any) => ({
          id: p.id,
          salon: p.salon_name || 'نام سالن ثبت نشده',
          amount: formatPrice(p.amount_irt),
          date: formatTimestampToJalali(p.created_at),
          orderCode: `#TX${p.id}`,
          serviceCount: p.payment_type === 'DEPOSIT' ? 'بیعانه نوبت' : 'کل خدمات',
          status: p.status === 'SUCCESS' ? 'success' : 'failed',
        }))

        setTxs(formattedApi)
      } catch (err) {
        console.warn('API error fetching payments:', err)
        setTxs([])
      }
    }

    loadTransactions()
  }, [])

  return (
    <div className="min-h-screen bg-[#F8F9FA]" dir="rtl">
      <CustomerPageHeader showBack title="تراکنشات" />

      <main className="mx-auto max-w-md space-y-4 px-4 pb-5 pt-4">
        {txs.length > 0 ? (
          txs.map((transaction) => {
            const isOpen = openId === transaction.id
            const isSuccess = transaction.status === 'success'

            return (
              <article className="rounded-[20px] border border-gray-200/80 bg-white p-4 space-y-4 shadow-sm" key={transaction.id}>
                {/* Card Header */}
                <div className="flex items-center justify-between">
                  <span
                    className={`flex items-center gap-1 rounded-full px-3 py-1.5 text-[12px] font-bold ${
                      isSuccess ? 'bg-[#D1E7DD] text-[#198754]' : 'bg-[#F8D7DA] text-[#DC3545]'
                    }`}
                  >
                    {isSuccess ? <CheckCircleIcon size={16} /> : <XCircleIcon size={16} />}
                    {isSuccess ? 'موفق' : 'ناموفق'}
                  </span>
                  <h2 className="text-[16px] font-bold text-[#1E1E1E]">{transaction.salon}</h2>
                </div>

                {/* Details list */}
                <dl className="space-y-3 text-[14px]">
                  <div className="flex justify-between">
                    <dt className="text-[#888888] font-medium">تعداد خدمات</dt>
                    <dd className="text-[#1E1E1E] font-semibold">{transaction.serviceCount}</dd>
                  </div>
                  <div className="flex justify-between items-center">
                    <dt className="text-[#888888] font-medium">تاریخ</dt>
                    <dd className="text-[#1E1E1E] font-semibold">{transaction.date}</dd>
                  </div>
                  <div className="flex justify-between items-center">
                    <dt className="text-[#888888] font-medium">مبلغ</dt>
                    <dd className="text-[#1E1E1E] font-bold">
                      {transaction.amount}
                    </dd>
                  </div>
                </dl>

                {/* Dashed Separator */}
                <div className="border-t border-dashed border-gray-200/80 my-2" />

                {/* Expandable Details */}
                {isOpen && <TransactionDetails orderCode={transaction.orderCode} />}

                {/* Toggle Expand Trigger */}
                <button
                  className="flex w-full items-center justify-center gap-2 py-1.5 text-[14px] font-bold text-[#0055AF] active:scale-95 transition-all"
                  onClick={() => setOpenId(isOpen ? null : transaction.id)}
                  type="button"
                >
                  <span>{isOpen ? 'بستن' : 'جزئیات بیشتر'}</span>
                  {isOpen ? <ArrowCircleUpIcon size={18} /> : <ArrowCircleDownIcon size={18} />}
                </button>
              </article>
            )
          })
        ) : (
          <div className="py-20 text-center text-gray-500 text-[14px]">
            هیچ تراکنشی ثبت نشده است
          </div>
        )}
      </main>
    </div>
  )
}
