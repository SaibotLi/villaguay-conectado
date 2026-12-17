import { createContext, useEffect, useMemo, useState } from 'react'
import {
	getUserProfile,
	login,
	loginWithGoogle,
	logout,
	observeAuthState,
	register,
	resendVerificationEmail,
	sendPasswordReset,
	validatePassword,
} from '../services/authService'

const AuthContext = createContext(null)

function AuthProvider({ children }) {
	const [user, setUser] = useState(null)
	const [loading, setLoading] = useState(true)

	useEffect(() => {
		if (import.meta.env.DEV && import.meta.env.VITE_DEV_ADMIN_SANDBOX === 'true') {
			const urlParams = new URLSearchParams(window.location.search)
			const requestedRole = urlParams.get('sandboxRole')
			if (requestedRole && ['admin', 'user', 'anon'].includes(requestedRole)) {
				window.localStorage.setItem('vc_dev_sandbox_role', requestedRole)
			}
			const syncSandboxUser = () => {
				const role = window.localStorage.getItem('vc_dev_sandbox_role') || 'admin'
				if (role === 'anon') {
					setUser(null)
				} else {
					setUser({
						uid: role === 'admin' ? 'dev-admin-uid' : 'dev-user-uid',
						email: role === 'admin' ? 'admin@villaguay.local' : 'vecino@villaguay.local',
						displayName: role === 'admin' ? 'Tobías (Admin)' : 'Usuario Común',
						role,
					})
				}
				setLoading(false)
			}
			syncSandboxUser()
			window.addEventListener('storage', syncSandboxUser)
			window.addEventListener('vc-sandbox-role-change', syncSandboxUser)
			return () => {
				window.removeEventListener('storage', syncSandboxUser)
				window.removeEventListener('vc-sandbox-role-change', syncSandboxUser)
			}
		}

		// Mantiene sincronizado el estado local con la sesión real en Firebase Authentication.
		const unsubscribe = observeAuthState(async (firebaseUser) => {
			if (!firebaseUser) {
				setUser(null)
				setLoading(false)
				return
			}

			try {
				// Enriquece el usuario de Authentication con el perfil guardado en Firestore.
				const profile = await getUserProfile(firebaseUser.uid)

				setUser({
					uid: firebaseUser.uid,
					email: firebaseUser.email,
					displayName: profile?.displayName ?? firebaseUser.displayName ?? '',
					role: profile?.role ?? null,
				})
			} catch {
				// Mantiene la app estable si falla la lectura del perfil.
				setUser({
					uid: firebaseUser.uid,
					email: firebaseUser.email,
					displayName: firebaseUser.displayName ?? '',
					role: null,
				})
			} finally {
				setLoading(false)
			}
		})

		return unsubscribe
	}, [])

	const value = useMemo(
		() => ({
			user,
			loading,
			register,
			login,
			loginWithGoogle,
			logout,
			resendVerificationEmail,
			sendPasswordReset,
			validatePassword,
		}),
		[user, loading],
	)

	return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export { AuthContext, AuthProvider }
