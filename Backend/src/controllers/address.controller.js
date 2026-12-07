const AddressModel = require("../models/address.model")
const mongoose = require("mongoose")

const validateAddressData = ({
  fullName,
  phoneNumber,
  label = "Home",
  address,
  city,
  district,
  state,
  country,
  pincode,
}) => {
  if (
    !fullName?.trim() ||
    !phoneNumber?.trim() ||
    !address?.trim() ||
    !city?.trim() ||
    !district?.trim() ||
    !state?.trim() ||
    !pincode?.trim()
  ) {
    return "Please fill in all required address fields";
  }

  if (!["Home", "Office", "Other"].includes(label)) {
    return "Please select a valid address label";
  }

  const phone = phoneNumber.replace(/[\s-]/g, "");

  if (!/^(?:\+91)?[6-9]\d{9}$/.test(phone)) {
    return "Enter a valid 10-digit Indian mobile number";
  }

  if (!/^\d{6}$/.test(pincode.trim())) {
    return "Enter a valid 6-digit PIN code";
  }

  if (address.trim().length < 10) {
    return "Enter your complete house number, street and locality";
  }

  if (country !== "India") {
    return "Currently, delivery addresses are supported only in India";
  }

  return null;
};


// Add new address
async function addAddress(req, res) {
  try {
    const validationError = validateAddressData(req.body);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    const {
      fullName,
      phoneNumber,
      label = "Home",
      address,
      city,
      district,
      state,
      country = "India",
      pincode,
      isDefault = false,
    } = req.body;

    // Count the user's saved addresses
    const addressCount = await AddressModel.countDocuments({
      user: req.user.id,
    });

    // Maximum 3 addresses per user
    if (addressCount >= 3) {
      return res.status(400).json({
        success: false,
        message: "You've reached the limit of 3 saved addresses. Please remove an existing address before adding another.",
      });
    }

    // First address is always default
    const makeDefault = addressCount === 0 || isDefault === true;

    // Clear the old default if needed
    if (makeDefault) {
      await AddressModel.updateMany(
        { user: req.user.id },
        { $set: { isDefault: false } }
      );
    }

    const newAddress = await AddressModel.create({
      user: req.user.id,
      fullName: fullName.trim(),
      phoneNumber: phoneNumber.trim(),
      label,
      address: address.trim(),
      city: city.trim(),
      district: district.trim(),
      state: state.trim(),
      country,
      pincode: pincode.trim(),
      isDefault: makeDefault,
    });

    return res.status(201).json({
      success: true,
      message: "Your address has been saved successfully!",
      address: newAddress,
    });
  } catch (error) {
    console.error("Add Address Error:", error);

    return res.status(500).json({
      success: false,
      message: "We couldn't save your address right now. Please try again.",
    });
  }
}

// Get user's addresses
async function getAddresses(req, res) {
   try {
    const addresses = await AddressModel.find({
      user: req.user.id,
    }).sort({
      isDefault: -1,
      createdAt: -1,
    });

    return res.status(200).json({
      success: true,
      message: "Your saved addresses have been loaded successfully.",
      addresses,
    });
  } catch (error) {
    console.error("Get Addresses Error:", error);

    return res.status(500).json({
      success: false,
      message: "We couldn't load your saved addresses. Please try again.",
    });
  }
}

// UPDATE ADDRESS
async function updateAddress(req, res) {
  try {
    const { id } = req.params;

    // Check for a valid MongoDB ID
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid address reference. Please refresh the page and try again.",
      });
    }

    const validationError = validateAddressData(req.body);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    const existingAddress = await AddressModel.findOne({
      _id: id,
      user: req.user.id,
    });

    if (!existingAddress) {
      return res.status(404).json({
        success: false,
        message: "We couldn't find this address in your saved addresses.",
      });
    }

    const {
      fullName,
      phoneNumber,
      label = "Home",
      address,
      city,
      district,
      state,
      country = "India",
      pincode,
      isDefault = false,
    } = req.body;

    // If selected as default, clear the previous default
    if (isDefault) {
      await AddressModel.updateMany(
        {
          user: req.user.id,
          _id: { $ne: id },
        },
        { $set: { isDefault: false } }
      );
    }

    existingAddress.fullName = fullName.trim();
    existingAddress.phoneNumber = phoneNumber.trim();
    existingAddress.label = label;
    existingAddress.address = address.trim();
    existingAddress.city = city.trim();
    existingAddress.district = district.trim();
    existingAddress.state = state.trim();
    existingAddress.country = country;
    existingAddress.pincode = pincode.trim();
    existingAddress.isDefault = isDefault;

    await existingAddress.save();

    return res.status(200).json({
      success: true,
      message: "Your address has been updated successfully!",
      address: existingAddress,
    });
  } catch (error) {
    console.error("Update Address Error:", error);

    return res.status(500).json({
      success: false,
      message: "We couldn't update your address right now. Please try again.",
    });
  }
}


// DELETE ADDRESS
async function deleteAddress(req, res) {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid address reference. Please refresh the page and try again.",
      });
    }

    const address = await AddressModel.findOne({
      _id: id,
      user: req.user.id,
    });

    if (!address) {
      return res.status(404).json({
        success: false,
        message: "We couldn't find this address in your saved addresses.",
      });
    }

    const wasDefault = address.isDefault;

    await AddressModel.deleteOne({
      _id: id,
      user: req.user.id,
    });

    // Assign another saved address as default
    if (wasDefault) {
      const nextAddress = await AddressModel.findOne({
        user: req.user.id,
      }).sort({ createdAt: -1 });

      if (nextAddress) {
        nextAddress.isDefault = true;
        await nextAddress.save();
      }
    }

    return res.status(200).json({
      success: true,
      message: "Your address has been removed successfully.",
    });
  } catch (error) {
    console.error("Delete Address Error:", error);

    return res.status(500).json({
      success: false,
      message: "We couldn't remove your address right now. Please try again.",
    });
  }
}


// SET DEFAULT ADDRESS
async function setDefaultAddress(req, res) {
   try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid address reference. Please refresh the page and try again.",
      });
    }

    const address = await AddressModel.findOne({
      _id: id,
      user: req.user.id,
    });

    if (!address) {
      return res.status(404).json({
        success: false,
        message: "We couldn't find this address in your saved addresses.",
      });
    }

    await AddressModel.updateMany(
      { user: req.user.id },
      { $set: { isDefault: false } }
    );

    address.isDefault = true;
    await address.save();

    return res.status(200).json({
      success: true,
      message: "Your default shipping address has been updated successfully!",
      address,
    });
  } catch (error) {
    console.error("Set Default Address Error:", error);

    return res.status(500).json({
      success: false,
      message: "We couldn't update your default address right now. Please try again.",
    });
  }
}


module.exports = { addAddress, getAddresses, updateAddress, deleteAddress, setDefaultAddress};