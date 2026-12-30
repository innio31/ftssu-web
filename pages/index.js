import { useState } from 'react'
import { useRouter } from 'next/router'
import Image from 'next/image'

export default function LoginPage() {
    const [step, setStep] = useState('id') // 'id' | 'password'
    const [idNumber, setIdNumber] = useState('')
    const [password, setPassword] = useState('')
    const [showPassword, setShowPassword] = useState(false)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')
    const [greetingName, setGreetingName] = useState('')
    const router = useRouter()

    const finishLogin = async (id, pwd) => {
        const response = await fetch('/api/verify_member.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id_number: id.toUpperCase(), password: pwd }),
        })
        const data = await response.json()

        if (data.success && data.member) {
            localStorage.setItem('ftssu_member', JSON.stringify(data.member))
            router.push('/dashboard')
            return
        }

        // A role that needs a password but wasn't given one -- reveal the field
        if (data.requires_password) {
            setStep('password')
            setError('')
        } else {
            setError(data.message || 'Invalid credentials')
        }
    }

    // Step 1: ID number only. We check whether this ID needs a password
    // before deciding whether to log in immediately or ask for one.
    const handleIdSubmit = async (e) => {
        e.preventDefault()
        setError('')

        if (!idNumber.trim()) {
            setError('Please enter your ID Card Number')
            return
        }

        setLoading(true)
        try {
            const response = await fetch('/api/check_login_method.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id_number: idNumber.toUpperCase() }),
            })
            const data = await response.json()

            if (!data.success) {
                setError(data.message || 'ID Number not found')
                setLoading(false)
                return
            }

            if (data.requires_password) {
                setGreetingName(data.first_name || '')
                setStep('password')
                setLoading(false)
            } else {
                // Member role -- no password needed, log straight in
                await finishLogin(idNumber, '')
                setLoading(false)
            }
        } catch (err) {
            setError('Network error. Please try again.')
            setLoading(false)
        }
    }

    // Step 2: password, only shown for roles that require one
    const handlePasswordSubmit = async (e) => {
        e.preventDefault()
        setError('')

        if (!password.trim()) {
            setError('Please enter your password')
            return
        }

        setLoading(true)
        try {
            await finishLogin(idNumber, password)
        } catch (err) {
            setError('Network error. Please try again.')
        }
        setLoading(false)
    }

    const backToIdStep = () => {
        setStep('id')
        setPassword('')
        setError('')
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-red-700 to-red-900 p-4">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-8">
                <div className="text-center mb-8">
                    <div className="w-20 h-20 relative mx-auto mb-4">
                        <Image
                            src="/ftssu-logo.png"
                            alt="FTSSU Logo"
                            fill
                            style={{ objectFit: 'contain' }}
                            priority
                        />
                    </div>
                    <h1 className="text-2xl font-bold text-gray-800">
                        {step === 'password' && greetingName ? `Welcome, ${greetingName}` : 'Welcome Back'}
                    </h1>
                    <p className="text-gray-500 text-sm mt-2">Faith Tabernacle Security Service Unit</p>
                </div>

                {error && (
                    <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                        <p className="text-red-600 text-sm text-center">{error}</p>
                    </div>
                )}

                {step === 'id' && (
                    <form onSubmit={handleIdSubmit}>
                        <div className="mb-6">
                            <label className="block text-gray-700 text-sm font-semibold mb-2">ID Card Number</label>
                            <input
                                type="text"
                                value={idNumber}
                                onChange={(e) => setIdNumber(e.target.value)}
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-600"
                                placeholder="e.g., FTSSU001"
                                style={{ textTransform: 'uppercase' }}
                                autoFocus
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full bg-red-600 text-white py-3 rounded-lg font-semibold hover:bg-red-700 disabled:opacity-50"
                        >
                            {loading ? 'Checking...' : 'Continue →'}
                        </button>
                    </form>
                )}

                {step === 'password' && (
                    <form onSubmit={handlePasswordSubmit}>
                        <div className="mb-2 flex items-center justify-between">
                            <label className="block text-gray-700 text-sm font-semibold">Password</label>
                            <button type="button" onClick={backToIdStep} className="text-xs text-red-600 hover:underline">
                                Not you? Change ID
                            </button>
                        </div>
                        <div className="relative mb-6">
                            <input
                                type={showPassword ? 'text' : 'password'}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full px-4 py-2 pr-12 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-600"
                                placeholder="Enter your password"
                                autoFocus
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                                aria-label={showPassword ? 'Hide password' : 'Show password'}
                            >
                                {showPassword ? (
                                    // Eye-off icon
                                    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                                    </svg>
                                ) : (
                                    // Eye icon
                                    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                    </svg>
                                )}
                            </button>
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full bg-red-600 text-white py-3 rounded-lg font-semibold hover:bg-red-700 disabled:opacity-50"
                        >
                            {loading ? 'Logging in...' : 'Login →'}
                        </button>
                    </form>
                )}

                <p className="text-center text-xs text-gray-400 mt-6">
                    {step === 'password'
                        ? 'Default password is your last name (lowercase)'
                        : 'Members sign in with their ID Card Number only'}
                </p>

                {/* Public entry point -- no login needed to report a stolen phone */}
                <div className="mt-6 pt-5 border-t border-gray-200 text-center">
                    <p className="text-sm text-gray-500 mb-2">Not a member? Lost a phone at a service?</p>
                    <a href="/report/" className="inline-block w-full border-2 border-red-600 text-red-600 py-3 rounded-lg font-semibold hover:bg-red-50">
                        📱 Report a stolen phone
                    </a>
                </div>
            </div>
        </div>
    )
}
