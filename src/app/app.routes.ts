import { Routes } from '@angular/router';
import { NotFound } from './not-found/not-found';
import { Register } from './auth/register/register';
import { Login } from './auth/login/login';
import { VerifyEmail } from './auth/verify-email/verify-email';
import { Spaceslist } from './spaces/spaceslist/spaceslist';
import { Spacesdetail } from './spaces/spacesdetail/spacesdetail';
import { SpaceCreation } from './spaces/space-creation/space-creation';
import { SpaceEdit } from './spaces/space-edit/space-edit';
import { ListMySpaces } from './spaces/list-my-spaces/list-my-spaces';
import { AllSpaces } from './spaces/all-spaces/all-spaces';
import { UserProfile } from './user/user-profile/user-profile';
import { logInGuard } from './guard/log-in-guard';
import { UserEdit } from './user/user-edit/user-edit';
import { NotificationList } from './user/user-notifications/notification-list/notification-list';
import { AdminSpaces } from './spaces/admin-spaces/admin-spaces';
import { adminGuard } from './guard/admin-guard';
import { publicadorGuard } from './guard/publicador-guard';
import { AdminUsers } from './user/admin-users/admin-users';
import { ClientRatingList } from './user/client-rating/client-rating-list/client-rating-list';

import { ReservationList } from './reservations/reservation-list/reservation-list';

import { ReservationDetails } from './reservations/reservation-details/reservation-details';
import { ReservationOwnerList } from './reservations/reservation-owner-list/reservation-owner-list';
import { formularioGuard } from './guard/formulario-guard';
import { CancellationPolicyPage } from './cancellation-policy-page/cancellation-policy-page';
import { MercadopagoCallback } from './mercadopago/mercadopago-callback/mercadopago-callback';
import { PaymentResult } from './reservations/payment-result/payment-result';
import { guestGuard } from './guard/guest-guard';


export const routes: Routes = [
    {path: '', redirectTo: 'espacios', pathMatch: 'full'},
    {path: 'login', component: Login, canActivate: [guestGuard]},
    {path: 'registro', component: Register, canDeactivate: [formularioGuard], canActivate: [guestGuard]},
    {path: 'verificar-email', component: VerifyEmail},
    {path: 'espacios', component: Spaceslist},
    {path: 'espacios/todos', component: AllSpaces},
    {path: 'espacios/crear', component: SpaceCreation, canActivate: [publicadorGuard], canDeactivate: [formularioGuard]},
    {path: 'espacios/espaciospropios', component: ListMySpaces, canActivate: [publicadorGuard]},
    {path: 'espacios/:id/editar', component: SpaceEdit, canActivate: [publicadorGuard], canDeactivate: [formularioGuard]},
    {path: 'espacios/:id', component: Spacesdetail, canDeactivate: [formularioGuard]},
    {path: 'reservas', component: ReservationList, canActivate: [logInGuard]},
    {path: 'reservas/recibidas', component: ReservationOwnerList, canActivate: [publicadorGuard]},
    {path: 'reservas/:idReservation', component: ReservationDetails, canActivate: [logInGuard]},
    {path: 'reservas/byspace/:idSpace', component: ReservationList, canActivate: [publicadorGuard]},
    {path: 'clientes/:idClient/resenas', component: ClientRatingList, canActivate: [logInGuard]},
    {path: 'perfil', component: UserProfile, canActivate: [logInGuard]},
    {path: 'perfil/editar', component: UserEdit, canActivate: [logInGuard], canDeactivate: [formularioGuard]},
    {path: 'notificaciones', component: NotificationList, canActivate: [logInGuard]},
    {path: 'admin/espacios', component: AdminSpaces, canActivate: [adminGuard]},
    {path: 'admin/usuarios', component: AdminUsers, canActivate: [adminGuard]},
    {path: 'admin/usuarios/:id', component: UserProfile, canActivate: [adminGuard]},
    {path: 'politica-de-cancelacion', component: CancellationPolicyPage},
    {path: 'mercadopago/callback', component: MercadopagoCallback, canActivate: [publicadorGuard]},
    {path: 'pago/resultado', component: PaymentResult, canActivate: [logInGuard]},
    {path:'**', component: NotFound}
];
