import { useState } from 'react'
import type { FormEvent } from 'react'
import CustomerPageHeader from '../components/CustomerPageHeader'
import { CalendarIcon } from '../components/CustomerIcons'

type ServicePreference = 'men' | 'women'

interface FieldProps {
  label: string
  children: React.ReactNode
}

function Field({ children, label }: FieldProps) {
  return (
    <label className="block">
      <span className="mb-2 block text-[13px] text-[#343A40]">{label}</span>
      {children}
    </label>
  )
}

const inputClassName =
  'h-12 w-full rounded-xl border border-[#ADB5BD] bg-white px-3 text-[14px] text-[#343A40] outline-none transition focus:border-[#0055AF]'

export default function ProfileInfo() {
  const [name, setName] = useState(localStorage.getItem('zibastar-profile-name') || '')
  const [birthday, setBirthday] = useState(localStorage.getItem('zibastar-profile-birthday') || '')
  const [preference, setPreference] = useState<ServicePreference>('men')
  const [city, setCity] = useState(localStorage.getItem('zibastar_city') || '')
  const [phone, setPhone] = useState(localStorage.getItem('zibastar_phone') || '')
  const [email, setEmail] = useState(localStorage.getItem('zibastar-profile-email') || '')
  const [saved, setSaved] = useState(false)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    localStorage.setItem('zibastar-profile-name', name)
    localStorage.setItem('zibastar-profile-birthday', birthday)
    localStorage.setItem('zibastar_city', city)
    localStorage.setItem('zibastar_phone', phone)
    localStorage.setItem('zibastar-profile-email', email)
    setSaved(true)
  }

  return (
    <div className="min-h-screen bg-white" dir="rtl">
      <CustomerPageHeader showBack title="Ø§Ø·Ù„Ø§Ø¹Ø§Øª Ø­Ø³Ø§Ø¨ Ú©Ø§Ø±Ø¨Ø±ÛŒ" />

      <form className="mx-auto flex min-h-[calc(100vh-62px)] max-w-md flex-col px-4 pb-5 pt-5" onSubmit={handleSubmit}>
        <div className="space-y-5">
          <Field label="Ù†Ø§Ù… Ùˆ Ù†Ø§Ù… Ø®Ø§Ù†ÙˆØ§Ø¯Ú¯ÛŒ">
            <input className={inputClassName} onChange={(event) => setName(event.target.value)} value={name} />
          </Field>

          <Field label="ØªØ§Ø±ÛŒØ® ØªÙˆÙ„Ø¯">
            <div className="relative">
              <input
                dir="ltr"
                className={`${inputClassName} text-left pl-11 font-mono`}
                onChange={(event) => setBirthday(event.target.value)}
                value={birthday}
              />
              <CalendarIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-[#767676]" size={21} />
            </div>
          </Field>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <button
              className={`h-12 rounded-xl border text-[14px] transition ${
                preference === 'men'
                  ? 'border-[#0055AF] bg-[#CCE4FF] text-[#0055AF]'
                  : 'border-[#ADB5BD] bg-white text-[#343A40]'
              }`}
              onClick={() => setPreference('men')}
              type="button"
            >
              Ø®Ø¯Ù…Ø§Øª Ù…Ø±Ø¯Ø§Ù†Ù‡
            </button>
            <button
              className={`h-12 rounded-xl border text-[14px] transition ${
                preference === 'women'
                  ? 'border-[#0055AF] bg-[#CCE4FF] text-[#0055AF]'
                  : 'border-[#ADB5BD] bg-white text-[#343A40]'
              }`}
              onClick={() => setPreference('women')}
              type="button"
            >
              Ø®Ø¯Ù…Ø§Øª Ø²Ù†Ø§Ù†Ù‡
            </button>
          </div>

          <Field label="Ø´Ù‡Ø±">
            <input
              className={inputClassName}
              onChange={(event) => setCity(event.target.value)}
              value={city}
            />
          </Field>

          <Field label="Ø´Ù…Ø§Ø±Ù‡ Ù‡Ù…Ø±Ø§Ù‡">
            <input
              dir="ltr"
              className={`${inputClassName} text-left font-mono`}
              inputMode="tel"
              onChange={(event) => setPhone(event.target.value)}
              value={phone}
            />
          </Field>

          <Field label="Ø§ÛŒÙ…ÛŒÙ„">
            <input
              dir="ltr"
              className={`${inputClassName} text-left font-mono`}
              inputMode="email"
              onChange={(event) => setEmail(event.target.value)}
              value={email}
            />
          </Field>
        </div>

        <div className="mt-auto pt-6">
          {saved && <p className="mb-3 text-center text-[13px] text-[#198754]">ØªØºÛŒÛŒØ±Ø§Øª Ø¨Ø§ Ù…ÙˆÙÙ‚ÛŒØª Ø«Ø¨Øª Ø´Ø¯.</p>}
          <button className="h-12 w-full rounded-xl bg-[#0055AF] text-[14px] font-semibold text-white" type="submit">
            Ø«Ø¨Øª ØªØºÛŒÛŒØ±Ø§Øª
          </button>
        </div>
      </form>
    </div>
  )
}
