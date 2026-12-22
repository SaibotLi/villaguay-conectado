import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { lazy, Suspense } from 'react'
import MainLayout from '../layouts/MainLayout'
import Home from '../pages/Home/Home'
import ProtectedRoute from '../components/ProtectedRoute/ProtectedRoute'
import News from '../pages/News/News'

const Events = lazy(() => import('../pages/Events/Events'))
const EventDetail = lazy(() => import('../pages/EventDetail/EventDetail'))
const CreateEvent = lazy(() => import('../pages/CreateEvent/CreateEvent'))
const EditEvent = lazy(() => import('../pages/EditEvent/EditEvent'))
const Login = lazy(() => import('../pages/Login/Login'))
const Register = lazy(() => import('../pages/Register/Register'))
const About = lazy(() => import('../pages/About/About'))
const Contact = lazy(() => import('../pages/Contact/Contact'))
const Admin = lazy(() => import('../pages/Admin/Admin'))
const MyInterests = lazy(() => import('../pages/MyInterests/MyInterests'))
const NotFound = lazy(() => import('../pages/NotFound/NotFound'))
const UsefulContacts = lazy(() => import('../pages/Services/UsefulContacts'))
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
					<Route path="eventos" element={<Suspense fallback={<p role="status">Cargando eventos…</p>}><Events /></Suspense>} />
					<Route path="eventos/:id" element={<Suspense fallback={<p role="status">Cargando detalle del evento…</p>}><EventDetail /></Suspense>} />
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
				<Route path="telefonos-utiles" element={<Suspense fallback={<p role="status">Cargando teléfonos útiles…</p>}><UsefulContacts /></Suspense>} />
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
					<Route path="proponer-evento" element={<Suspense fallback={<p role="status">Cargando formulario de evento…</p>}><CreateEvent /></Suspense>} />
					<Route path="login" element={<Suspense fallback={<p role="status">Cargando inicio de sesión…</p>}><Login /></Suspense>} />
					<Route path="register" element={<Suspense fallback={<p role="status">Cargando registro…</p>}><Register /></Suspense>} />
					<Route path="sobre" element={<Suspense fallback={<p role="status">Cargando información del sitio…</p>}><About /></Suspense>} />
					<Route path="contacto" element={<Suspense fallback={<p role="status">Cargando contacto…</p>}><Contact /></Suspense>} />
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
								<Suspense fallback={<p role="status">Cargando intereses…</p>}><MyInterests /></Suspense>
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
								<Suspense fallback={<p role="status">Cargando panel de eventos…</p>}><Admin /></Suspense>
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
								<Suspense fallback={<p role="status">Cargando edición del evento…</p>}><EditEvent /></Suspense>
							</ProtectedRoute>
						)}
					/>
					<Route path="*" element={<Suspense fallback={<p role="status">Cargando página…</p>}><NotFound /></Suspense>} />
				</Route>
			</Routes>
		</BrowserRouter>
	)
}

export default AppRouter
