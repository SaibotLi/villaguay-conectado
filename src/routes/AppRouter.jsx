import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { lazy, Suspense } from 'react'
import MainLayout from '../layouts/MainLayout'
import Home from '../pages/Home/Home'
import Events from '../pages/Events/Events'
import EventDetail from '../pages/EventDetail/EventDetail'
import CreateEvent from '../pages/CreateEvent/CreateEvent'
import EditEvent from '../pages/EditEvent/EditEvent'
import Login from '../pages/Login/Login'
import Register from '../pages/Register/Register'
import About from '../pages/About/About'
import Contact from '../pages/Contact/Contact'
import Admin from '../pages/Admin/Admin'
import MyInterests from '../pages/MyInterests/MyInterests'
import NotFound from '../pages/NotFound/NotFound'
import ProtectedRoute from '../components/ProtectedRoute/ProtectedRoute'
import UsefulContacts from '../pages/Services/UsefulContacts'
import News from '../pages/News/News'

const Services = lazy(() => import('../pages/Services/Services'))
const AdminServices = lazy(() => import('../pages/AdminServices/AdminServices'))
const MyBusiness = lazy(() => import('../pages/MyBusiness/MyBusiness'))
const Terms = lazy(() => import('../pages/Terms/Terms'))
const AdminNews = lazy(() => import('../pages/News/AdminNews'))
const AdminPromotions = lazy(() => import('../pages/News/AdminPromotions'))
const Rentals = lazy(() => import('../pages/Rentals/Rentals'))
const RentalDetail = lazy(() => import('../pages/Rentals/RentalDetail'))
const AdminRentals = lazy(() => import('../pages/Rentals/AdminRentals'))
const OpenNow = lazy(() => import('../pages/OpenNow/OpenNow'))
const Cinema = lazy(() => import('../pages/Cinema/Cinema'))
const AdminCinema = lazy(() => import('../pages/Cinema/AdminCinema'))
const Community = lazy(() => import('../pages/Community/Community'))
const AdminCommunity = lazy(() => import('../pages/Community/AdminCommunity'))
const AdminAlerts = lazy(() => import('../pages/AdminAlerts/AdminAlerts'))
const StoryGenerator = lazy(() => import('../pages/StoryGenerator/StoryGenerator'))

function AppRouter() {
	return (
		<BrowserRouter>
			<Routes>
				<Route path="/" element={<MainLayout />}>
					<Route index element={<Home />} />
					<Route path="eventos" element={<Events />} />
					<Route path="eventos/:id" element={<EventDetail />} />
				<Route path="servicios/:id?" element={<Suspense fallback={<p role="status">Cargando servicios…</p>}><Services /></Suspense>} />
				<Route path="alquileres" element={<Suspense fallback={<p role="status">Cargando alquileres…</p>}><Rentals /></Suspense>} />
				<Route path="alquileres/:id" element={<Suspense fallback={<p role="status">Cargando propiedad…</p>}><RentalDetail /></Suspense>} />
				<Route path="abierto-ahora" element={<Suspense fallback={<p role="status">Cargando abiertos ahora…</p>}><OpenNow /></Suspense>} />
				<Route path="cine" element={<Suspense fallback={<p role="status">Cargando cartelera…</p>}><Cinema /></Suspense>} />
				<Route path="admin/cine" element={
					<ProtectedRoute requiredRole="admin">
						<Suspense fallback={<p role="status">Cargando panel de cine…</p>}><AdminCinema /></Suspense>
					</ProtectedRoute>
				} />
				<Route path="comunidad" element={<Suspense fallback={<p role="status">Cargando comunidad…</p>}><Community /></Suspense>} />
				<Route path="admin/comunidad" element={
					<ProtectedRoute requiredRole="admin">
						<Suspense fallback={<p role="status">Cargando moderación…</p>}><AdminCommunity /></Suspense>
					</ProtectedRoute>
				} />
				<Route path="admin/avisos" element={
					<ProtectedRoute requiredRole="admin">
						<Suspense fallback={<p role="status">Cargando avisos…</p>}><AdminAlerts /></Suspense>
					</ProtectedRoute>
				} />
				<Route path="admin/historia" element={
					<ProtectedRoute requiredRole="admin">
						<Suspense fallback={<p role="status">Cargando generador…</p>}><StoryGenerator /></Suspense>
					</ProtectedRoute>
				} />
				<Route path="telefonos-utiles" element={<UsefulContacts />} />
					<Route path="noticias" element={<News />} />
					<Route path="admin/alquileres" element={
						<ProtectedRoute requiredRole="admin">
							<Suspense fallback={<p role="status">Cargando panel de alquileres…</p>}><AdminRentals /></Suspense>
						</ProtectedRoute>
					} />
					<Route path="admin/destacados" element={
						<ProtectedRoute requiredRole="admin">
							<Suspense fallback={<p role="status">Cargando destacados…</p>}><AdminPromotions /></Suspense>
						</ProtectedRoute>
					} />
					<Route path="admin/noticias" element={
						<ProtectedRoute requiredRole="admin">
							<Suspense fallback={<p role="status">Cargando panel de noticias…</p>}><AdminNews /></Suspense>
						</ProtectedRoute>
					} />
					<Route path="proponer-evento" element={<CreateEvent />} />
					<Route path="login" element={<Login />} />
					<Route path="register" element={<Register />} />
					<Route path="sobre" element={<About />} />
					<Route path="contacto" element={<Contact />} />
					<Route
						path="terminos"
						element={(
							<Suspense fallback={<p role="status">Cargando términos…</p>}>
								<Terms />
							</Suspense>
						)}
					/>
					<Route
						path="mis-intereses"
						element={(
							<ProtectedRoute>
								<MyInterests />
							</ProtectedRoute>
						)}
					/>
					<Route
						path="mi-negocio"
						element={(
							<ProtectedRoute>
								<Suspense fallback={<p role="status">Cargando mi negocio…</p>}>
									<MyBusiness />
								</Suspense>
							</ProtectedRoute>
						)}
					/>
					<Route
						path="admin"
						element={(
							<ProtectedRoute requiredRole="admin">
								<Admin />
							</ProtectedRoute>
						)}
					/>
					<Route
						path="admin/servicios"
						element={(
							<ProtectedRoute requiredRole="admin">
								<Suspense fallback={<p role="status">Cargando panel de servicios…</p>}>
									<AdminServices />
								</Suspense>
							</ProtectedRoute>
						)}
					/>
					<Route
						path="admin/eventos/:id/editar"
						element={(
							<ProtectedRoute requiredRole="admin">
								<EditEvent />
							</ProtectedRoute>
						)}
					/>
					<Route path="*" element={<NotFound />} />
				</Route>
			</Routes>
		</BrowserRouter>
	)
}

export default AppRouter
