import React, { useEffect } from 'react'
import api from '../services/api'

const PaymentTest = () => {

    useEffect(() => {
        const script = document.createElement("script")
        script.src = "https://checkout.razorpay.com/v1/checkout.js"
        script.async = true

        document.body.appendChild(script)

        return () => {
            document.body.removeChild(script)
        }
    },[])

  const handlePayment = async ()=> {
    try{ 
         // creating razorpay payment
         const response =  await api.post("/payment/create-order")

         const razorpayOrder = response.data.order
      
         // razorpay checkout option 
          const options = {
            key : import.meta.env.VITE_RAZORPAY_KEY_ID,
            amount:razorpayOrder.amount,
            currency:razorpayOrder.currency,
            name:"Soft Knot Crochet",
            description:"Test payment",

            order_id: razorpayOrder.id,
             handler: async function (paymentResponse) {
                console.log("payment respone", paymentResponse)

                 try{
            const verifyPayment = await api.post("/payment/verify",{
                 ...paymentResponse,
                    paymentMethod: "CARD",
                     shippingAddress: {
                    fullName: "Deep Rewale",
                    phoneNumber: "9876543210",
                    address: "Test Address",
                    city: "Nallasopara",
                    state: "Maharashtra",
                    country: "India",
                    pincode: "401209"
                }

            })

                 console.log("Verification Response:", verifyPayment.data)
                 }catch(error){
                console.error(
                "Verification Error:",
                error.response?.data || error.message
            );
                 }

            },

            prefill:{
                name:"Deep Rewale",
                email:"deeprewale288@gmail.com"
            },
             theme: {
                color: "#6B8E23"
            }
          }

          // create razorpay checkout
          const razorpay = new window.Razorpay(options)

          //open checkout
          razorpay.open()
    }catch(error){
 console.error(
                "Payment Error:",
                error.response?.data || error.message
            );

    }
  }
  return (
    <div>
        <h1>payment test</h1>
       
        <button className='p-2 bg-blue-300 cursor-pointer' onClick={handlePayment}>pay with razorpay</button>
    </div>
  )
}

export default PaymentTest