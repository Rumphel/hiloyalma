import { useEffect, useState } from 'react'
import { useCart } from '../stores/cart'
import { updateCart } from '../api/cart'
import { initMercadoPago, CardPayment } from '@mercadopago/sdk-react'
import { getSavedAddresses, saveAddress, removeAddress } from '../lib/savedAddresses'
import '../styles/Checkout.css'
import { useAuth } from '../stores/auth'
import { getMe } from '../api/auth'
import { PayPalScriptProvider, PayPalButtons } from '@paypal/react-paypal-js'
import { createOrder, payOrder, createPayPalOrder, capturePayPalOrder } from '../api/orders'

//idiomas
import { localePath } from '../i18n/routing'
import { getT } from '../i18n/ui'
//const t = getT(lang)

const PAYPAL_CLIENT_ID = import.meta.env.PUBLIC_PAYPAL_CLIENT_ID

if (import.meta.env.PUBLIC_MP_PUBLIC_KEY) {
  initMercadoPago(import.meta.env.PUBLIC_MP_PUBLIC_KEY, { locale: 'es-MX' })
}

const initialForm = {
  fullName: '',
  email: '',
  phone: '',
  address: '',
  city: '',
  state: '',
  zipCode: '',
  country: 'México',
  paymentMethod: 'card',
}

export default function Checkout({ lang = 'es'}) {
  const t = getT(lang)

  const { items, totals, clearCart } = useCart()
  const [form, setForm] = useState(initialForm)
  const [placed, setPlaced] = useState(false)
  const [orderInfo, setOrderInfo] = useState(null)
  const user = useAuth((s) => s.user)
  const logout = useAuth((s) => s.logout)

  //direccion en cache
  const userId = user?.id || user?.email || null
  const [savedAddresses, setSavedAddresses] = useState([])
  const [addressChoice, setAddressChoice] = useState('new')
  const [saveForLater, setSaveForLater] = useState(true)

  useEffect(() => {
    const saved = getSavedAddresses(userId)
    setSavedAddresses(saved)
    setAddressChoice(saved.length ? saved[0].id : 'new')
  }, [userId])

  function handleRemoveAddress(id){
    removeAddress(userId, id)
    const saved = getSavedAddresses(userId)
    setSavedAddresses(saved)
    if(addressChoice === id) setAddressChoice(saved.length ? saved[0].id : 'new')
  }
  //direccion en cache
  
  function handleChange(e) {
    //mejor manejo de phone con clean, revisar cambios del jsx (se quito el oninput)
    const { name, value } = e.target
    const clean = name === 'phone' ? value.replace(/\D/g, ''): value
    setForm((prev) => ({ ...prev, [name]: clean }))
  }

  function buildPayer() {
    const parts = form.fullName.trim().split(/\s+/)
    return {
      email: form.email,
      firstName: parts[0],
      lastName: parts.slice(1).join(' ') || parts[0],
    }
  }

  function goToResult(result) {
    if (result.paid) {
      window.location.href = '/pago/exito'
      return
    }
    if (result.status === 'failed') {
      const motivo = result.statusDetail ? `?motivo=${encodeURIComponent(result.statusDetail)}` : ''
      window.location.href = `/pago/error${motivo}`
      return
    }
    const q = new URLSearchParams()
    if (result.reference) q.set('ref', result.reference)
    if (result.ticketUrl) q.set('ticket', result.ticketUrl)
    window.location.href = `/pago/pendiente?${q.toString()}`
  }

  async function handleCardSubmit(formData, additionalData) {
    try {
      const res = await payOrder({
        orderId: orderInfo.id,
        paymentOption: 'card',
        payer: {
          ...buildPayer(),
          identificationType: formData.payer?.identification?.type,
          identificationNumber: formData.payer?.identification?.number,
        },
        card: {
          token: formData.token,
          paymentMethodId: formData.payment_method_id,
          paymentMethodType: additionalData?.paymentTypeId ?? 'credit_card',
          installments: formData.installments,
        },
      })
      goToResult(res.payOrder)
    } catch (err) {
      alert(err.message || 'No se pudo procesar el pago')
      throw err
    }
  }

  async function handleSubmit(e) {
    e.preventDefault()

    if (!user) {
      alert('Debes iniciar sesión para realizar un pedido')
      window.location.href = '/login'
      return
    }

    const sinStock = items.find((it) => it.quantity > it.product.stock)
    if (sinStock) {
      alert(`No hay suficiente stock de "${sinStock.product.name}"`)
      return
    }

    try {
      //direccion en cache
      const selectedSaved = savedAddresses.find((a) => a.id === addressChoice)
      const address = selectedSaved ? {
        street: selectedSaved.street,
        city: selectedSaved.city,
        state: selectedSaved.state,
        zipCode: selectedSaved.zipCode,
        country: selectedSaved.country,
      } : {
        street: form.address,
        city: form.city,
        state: form.state,
        zipCode: form.zipCode,
        country: form.country,
      }

      await updateCart(items)
      const response = await createOrder(address)
      const orderId = response.createOrder.id

      if(selectedSaved || saveForLater) saveAddress(userId, address)

      //agregamos pagoamigo  
      if (form.paymentMethod === 'card' || form.paymentMethod === 'paypal') {
        setOrderInfo({ id: orderId, total: Number(response.createOrder.total), method: form.paymentMethod, })
        return
      }

      const res = await payOrder({
        orderId,
        paymentOption: form.paymentMethod,
        payer: buildPayer(),
      })
      goToResult(res.payOrder)

    } catch (err) {
      alert(err.message || 'Error al crear el pedido')
    }
  }
  if (!user && !placed) {
    return (
      <div className="container checkout-page">
        <p>{t('checkout.needLogIn')}</p>
        <a href="/login" className="btn btn-primary">{t('checkout.logIn')}</a>
      </div>
    )
  }

  if (items.length === 0 && !placed) {
    return (
      <div className="container checkout-page">
        <p>{t('checkout.emptyCart')}</p>
        <a href="/" className="btn btn-primary">
          {t('checkout.seeColections')}
        </a>
      </div>
    )
  }

  if (placed) {
    return (
      <div className="container checkout-page checkout-page--confirm">
        <h1>{t('checkout.payRec')}</h1>
        <p>
          {t('checkout.contact')} <strong>{form.email || 'tu correo'}</strong> {t('checkout.confirmation')}
        </p>
        <button className="btn btn-primary" onClick={() => window.location.href = '/'}>
          {t('checkout.backToHome')}
        </button>
      </div>
    )
  }

  if (orderInfo) {
    //pagoamigo
    if (orderInfo.method === 'paypal') {
    return (
      <div className="container checkout-page">
        <h1 className="checkout-page__title">PayPal</h1>
        <p>Total: ${orderInfo.total.toFixed(2)} MXN</p>
        <PayPalScriptProvider options={{ 'client-id': PAYPAL_CLIENT_ID, currency: 'MXN' }}>
          <PayPalButtons
            style={{ layout: 'vertical' }}
            createOrder={() => createPayPalOrder(orderInfo.id)}
            onApprove={async (data) => {
              try {
                const res = await capturePayPalOrder(orderInfo.id, data.orderID)
                goToResult(res)
              } catch (err) {
                alert(err.message || 'No se pudo procesar el pago con PayPal')
              }
            }}
            onError={(err) => {
              console.error(err)
              alert('Ocurrió un error con PayPal. Intenta de nuevo.')
            }}
          />
        </PayPalScriptProvider>
      </div>
    )
    }

    return (
      <div className="container checkout-page">
        <h1 className="checkout-page__title">{t('checkout.card')}</h1>
        <p>{t('checkout.total')} ${orderInfo.total.toFixed(2)} MXN</p>
        <CardPayment
          initialization={{ amount: orderInfo.total, payer: { email: form.email } }}
          onSubmit={handleCardSubmit}
          onError={(e) => console.error(e)}
        />
      </div>
    )
  }

  return (
    <div className="container checkout-page">
      <h1 className="checkout-page__title">Checkout</h1>

      <div className="checkout-page__layout">
        <form className="checkout-form" onSubmit={handleSubmit}>
          <h2>{t('checkout.shippingDetails')}</h2>

          <div className="checkout-form__field">
            <label htmlFor="fullName">{t('checkout.name')}</label>
            <input type="text" id="fullName" name="fullName" required value={form.fullName} onChange={handleChange} />
          </div>

          <div className="checkout-form__row">
            <div className="checkout-form__field">
              <label htmlFor="email">{t('checkout.mail')}</label>
              <input
                id="email"
                name="email"
                type="email"
                required
                value={form.email}
                onChange={handleChange}
              />
            </div>
            <div className="checkout-form__field">
              <label htmlFor="phone">{t('checkout.phone')}</label>
              <input type="tel" maxLength="10" minLength="10" pattern="[0-9]{10}" placeholder="Ej: 3312345678" id="phone" name="phone" required value={form.phone} onChange={handleChange} />
            </div>
          </div>




          {savedAddresses.length > 0 && (
            <div className="checkout-form__field">
              <label>{t('checkout.address')}</label>

              {savedAddresses.map((a) => (
                <div key={a.id} className="saved-address">
                  <label className="liveAid">
                    <input className="mfn" type="radio" name="addressChoice" checked={addressChoice === a.id} onChange={() => setAddressChoice(a.id)}/>{' '}
                    {a.street}, {a.city}, {a.state}, {a.zipCode}, {a.country}
                  </label>
                  <button type="button" className="saved-address__remove" onClick={() => handleRemoveAddress(a.id)}>{t('checkout.delete')}</button>
                </div>
              ))}

              <div className="saved-address">
                <label className="liveAid">
                  <input className="mfn" type="radio" name="addressChoice" checked={addressChoice === 'new'} onChange={() => setAddressChoice('new')}/>{' '}
                  {t('checkout.newAddress')}
                </label>
              </div>

            </div>
          )}

          {addressChoice === 'new' && (
            <>
              <div className="checkout-form__field">
                <label htmlFor="address">{t('checkout.nAddress')}</label>
                <input type="text" autoComplete="address-line1" placeholder="Av. Juárez 123" id="address" name="address" required value={form.address} onChange={handleChange} />
              </div>

              <div className="checkout-form__field">
                <label htmlFor="city">{t('checkout.city')}</label>
                <input type="text" id="city" autoComplete="address-level2" placeholder="Ej: Guadalajara" name="city" required value={form.city} onChange={handleChange} />
              </div>

              <div className="checkout-form__row">
                <div className="checkout-form__field">
                <label htmlFor="state">{t('checkout.state')}</label>
                <input type="text" id="state" name="state" required value={form.state} onChange={handleChange} />
              </div>

              <div className="checkout-form__field">
                <label htmlFor="zipCode">{t('checkout.zipCode')}</label>
                <input type="text" id="zipCode" name="zipCode" required value={form.zipCode} onChange={handleChange} />
              </div>
              </div>

              <div className="checkout-form__field">
                <label htmlFor="country">{t('checkout.country')}</label>
                <input type="text" id="country" name="country" required value={form.country} onChange={handleChange} />
              </div>

              <label className="checkout-form__check">
                <input type="checkbox" checked={saveForLater} onChange={(e) => setSaveForLater(e.target.checked)}/>{' '}
                {t('checkout.saveAddress')}
              </label>
            </>
          )}



          <h2>{t('checkout.payment')}</h2>
          <div className="checkout-form__field">
            <label htmlFor="paymentMethod">{t('checkout.payMethod')}</label>
            <select id="paymentMethod" name="paymentMethod" value={form.paymentMethod} onChange={handleChange}>
              <option value="card">{t('checkout.debitOrCredit')}</option>
              <option value="spei">{t('checkout.spei')}</option>
              <option value="oxxo">{t('checkout.oxxo')}</option>
              {PAYPAL_CLIENT_ID && <option value="paypal">{t('checkout.paypal')}</option>}
            </select>
          </div>

          <button type="submit" className="btn btn-primary checkout-form__submit">
            {t('checkout.confirm')} = ${totals.subtotal.toFixed(2)} {items[0]?.product.currency || 'MXN'}
          </button>
        </form>

        <aside className="checkout-summary stitch-border">
          <h2 className="checkout-summary__title">{t('checkout.yourOrder')}</h2>
          <ul className="checkout-summary__list">
            {items.map((item) => {
              const unitPrice = item.product.price
              return (
                <li key={item.id}>
                  <span>
                    {item.product.name} × {item.quantity}
                    {(item.customization_text || item.wrap) && (
                      <span className="checkout-summary__custom">
                        {item.customization_text && ` · ${t('cart.customText')}: ${item.customization_text}`}
                        {item.wrap && ` · ${t('cart.gift')}`}
                      </span>
                    )}
                  </span>
                  <span>${(unitPrice * item.quantity).toFixed(2)}</span>
                </li>
              )
            })}
          </ul>
          <div className="checkout-summary__total">
            <span>Total</span>
            <span>${totals.subtotal.toFixed(2)} {items[0]?.product.currency || 'MXN'}</span>
          </div>
        </aside>
      </div>
    </div>
  )
}
