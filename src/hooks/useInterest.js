import { useEffect, useRef, useState } from 'react'
import {
	getInterestCount,
	isInterested,
	toggleInterest,
} from '../services/interestService'

function useInterest(eventId, userId) {
	const [interested, setInterested] = useState(false)
	const [count, setCount] = useState(0)
	const [loading, setLoading] = useState(true)
	const [error, setError] = useState('')
	const lock = useRef(false)

	useEffect(() => {
		if (!eventId) {
			return
		}

		let isMounted = true

		async function loadInterest() {
			// Mantiene sincronizado el estado local de interes para el evento actual.
			setLoading(true)
			setError('')

			try {
				const interestCount = await getInterestCount(eventId)
				const interestedValue = userId
					? await isInterested(eventId, userId)
					: false

				if (!isMounted) {
					return
				}

				setCount(interestCount)
				setInterested(interestedValue)
			} catch {
				if (isMounted) setError('No pudimos consultar los intereses. Recargá para volver a intentar.')
			} finally {
				if (isMounted) {
					setLoading(false)
				}
			}
		}

		loadInterest()

		return () => {
			isMounted = false
		}
	}, [eventId, userId])

	// Alterna el interes y actualiza el estado sin recargar la pagina.
	async function toggle() {
		if (!eventId || !userId || lock.current || loading) {
			return false
		}

		lock.current = true
		setLoading(true)
		setError('')
		try {
			const nextInterested = await toggleInterest(eventId, userId)
			setInterested(nextInterested)
			setCount((previousCount) => {
				if (nextInterested) {
					return previousCount + 1
				}

				return Math.max(0, previousCount - 1)
			})
			return nextInterested
		} catch {
			setError('No pudimos guardar el interés. Intentá nuevamente.')
			return false
		} finally {
			lock.current = false
			setLoading(false)
		}
	}

	if (!eventId) {
		return { interested: false, count: 0, loading: false, toggle }
	}

	return { interested, count, loading, toggle, error }
}

export { useInterest }
